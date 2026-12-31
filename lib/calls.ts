import "server-only";

import { createHash, randomBytes } from "crypto";
import { deleteSetting, getSetting, setSetting } from "@/lib/settings";

/**
 * Team calls are provided by Daily.co (managed WebRTC).
 *
 * The Daily API key lives server-side only: in the settings store (set once
 * through the one-time /setup/daily-key page) or, as a fallback, in the
 * DAILY_API_KEY server env var. It is never sent to a client, never rendered
 * and never returned by an API response — the calls API returns only a
 * short-lived room URL + meeting token for the signed-in user.
 *
 * Pricing: 10,000 participant-minutes a month are free, then pay-as-you-go.
 */

export const DAILY_KEY_SETTING = "daily.apiKey";
export const DAILY_DOMAIN_SETTING = "daily.domain";
const SETUP_TOKEN_HASH_SETTING = "setup.dailyKey.tokenHash";
const SETUP_TOKEN_EXPIRES_SETTING = "setup.dailyKey.expiresAt";
const SETUP_TOKEN_USED_SETTING = "setup.dailyKey.usedAt";

export const DAILY_SETUP_TTL_HOURS = 24;
const DAILY_API_BASE = "https://api.daily.co/v1";

export type DailyConfig = { apiKey: string; domain: string };

export async function getDailyConfig(): Promise<DailyConfig | null> {
  const apiKey = (await getSetting(DAILY_KEY_SETTING)) || process.env.DAILY_API_KEY || "";
  if (!apiKey) return null;
  const domain =
    process.env.DAILY_DOMAIN || (await getSetting(DAILY_DOMAIN_SETTING)) || "grina.daily.co";
  return { apiKey, domain };
}

export async function callsConfigured(): Promise<boolean> {
  return (await getDailyConfig()) !== null;
}

/** Create a private Daily room (Prebuilt UI, ~2h) + a participant token. */
export async function createDailyCall(input: {
  channelId: string;
  userId: string;
  userName: string;
}): Promise<{ roomUrl: string; token: string; joinUrl: string } | null> {
  const config = await getDailyConfig();
  if (!config) return null;

  const expiresAt = Math.floor(Date.now() / 1000) + 2 * 60 * 60;
  const roomName = `ulo-${input.channelId.replace(/[^a-zA-Z0-9-_]/g, "-").slice(0, 40)}-${randomBytes(4).toString("hex")}`;

  const roomResponse = await fetch(`${DAILY_API_BASE}/rooms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      name: roomName,
      privacy: "private",
      properties: {
        exp: expiresAt,
        enable_prebuilt_ui: true,
      },
    }),
  }).catch(() => null);
  if (!roomResponse || !roomResponse.ok) return null;

  const room = (await roomResponse.json().catch(() => null)) as { url?: string } | null;
  if (!room?.url) return null;

  const tokenResponse = await fetch(`${DAILY_API_BASE}/meeting-tokens`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      properties: {
        room_name: roomName,
        user_id: input.userId,
        user_name: input.userName,
        is_owner: false,
        exp: expiresAt,
      },
    }),
  }).catch(() => null);
  if (!tokenResponse || !tokenResponse.ok) return null;

  const tokenData = (await tokenResponse.json().catch(() => null)) as { token?: string } | null;
  if (!tokenData?.token) return null;

  return {
    roomUrl: room.url,
    token: tokenData.token,
    joinUrl: `${room.url}?t=${tokenData.token}`,
  };
}

/* ------------------------------------------------------------------ */
/* One-time setup token for /setup/daily-key                           */
/*                                                                     */
/* The deploy step generates the token on the server and stores only   */
/* its SHA-256 hash (+ expiry) in the settings store. The page checks  */
/* the hash; a successful key save burns the token (single use, 24h).  */
/* ------------------------------------------------------------------ */

export function hashSetupToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function dailySetupStillValid(token: string): Promise<boolean> {
  if (!token) return false;
  // Once a key is saved the setup page is gone for good.
  if (await getSetting(DAILY_KEY_SETTING)) return false;
  const [hash, expiresAt, usedAt] = await Promise.all([
    getSetting(SETUP_TOKEN_HASH_SETTING),
    getSetting(SETUP_TOKEN_EXPIRES_SETTING),
    getSetting(SETUP_TOKEN_USED_SETTING),
  ]);
  if (!hash || usedAt) return false;
  if (hash !== hashSetupToken(token)) return false;
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() > Date.now();
}

/** Save the Daily API key and burn the setup token. Returns false if the token is no longer valid. */
export async function saveDailyKeyFromSetup(token: string, apiKey: string): Promise<boolean> {
  if (!(await dailySetupStillValid(token))) return false;
  await setSetting(DAILY_KEY_SETTING, apiKey);
  await setSetting(SETUP_TOKEN_USED_SETTING, new Date().toISOString());
  await deleteSetting(SETUP_TOKEN_HASH_SETTING);
  await deleteSetting(SETUP_TOKEN_EXPIRES_SETTING);
  return true;
}
