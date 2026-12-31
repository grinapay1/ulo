import "server-only";

import { createHash, randomBytes, randomUUID } from "crypto";
import { getPrisma } from "@/lib/prisma";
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

/* ------------------------------------------------------------------ */
/* Shared room per channel                                             */
/*                                                                     */
/* A channel has ONE live call at a time: a single Daily room stored   */
/* in a CallSession row. The first person to start creates the room;   */
/* everyone else gets their own meeting token for the SAME room, so    */
/* people actually meet each other. (The previous version created a    */
/* brand-new room per click, so two people could never meet.)          */
/* ------------------------------------------------------------------ */

const CALL_TTL_SECONDS = 2 * 60 * 60;

function dailyHeaders(apiKey: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
}

async function createDailyRoom(
  config: DailyConfig,
  channelId: string,
): Promise<{ roomName: string; roomUrl: string; expiresAt: number } | null> {
  const expiresAt = Math.floor(Date.now() / 1000) + CALL_TTL_SECONDS;
  const roomName = `ulo-${channelId.replace(/[^a-zA-Z0-9-_]/g, "-").slice(0, 40)}-${randomBytes(4).toString("hex")}`;

  const roomResponse = await fetch(`${DAILY_API_BASE}/rooms`, {
    method: "POST",
    headers: dailyHeaders(config.apiKey),
    body: JSON.stringify({
      name: roomName,
      privacy: "private",
      properties: {
        exp: expiresAt,
      },
    }),
  }).catch(() => null);
  if (!roomResponse || !roomResponse.ok) return null;

  const room = (await roomResponse.json().catch(() => null)) as { url?: string } | null;
  if (!room?.url) return null;
  return { roomName, roomUrl: room.url, expiresAt };
}

async function createDailyToken(
  config: DailyConfig,
  input: { roomName: string; userId: string; userName: string; expiresAt: number },
): Promise<string | null> {
  const tokenResponse = await fetch(`${DAILY_API_BASE}/meeting-tokens`, {
    method: "POST",
    headers: dailyHeaders(config.apiKey),
    body: JSON.stringify({
      properties: {
        room_name: input.roomName,
        user_id: input.userId,
        user_name: input.userName,
        is_owner: false,
        exp: input.expiresAt,
      },
    }),
  }).catch(() => null);
  if (!tokenResponse || !tokenResponse.ok) return null;

  const tokenData = (await tokenResponse.json().catch(() => null)) as { token?: string } | null;
  return tokenData?.token ?? null;
}

/** 200 = room exists, 404 = gone, null = could not tell (network/other). */
async function dailyRoomStatus(config: DailyConfig, roomName: string): Promise<number | null> {
  const response = await fetch(`${DAILY_API_BASE}/rooms/${encodeURIComponent(roomName)}`, {
    headers: dailyHeaders(config.apiKey),
  }).catch(() => null);
  return response?.status ?? null;
}

async function deleteDailyRoom(config: DailyConfig, roomName: string): Promise<void> {
  await fetch(`${DAILY_API_BASE}/rooms/${encodeURIComponent(roomName)}`, {
    method: "DELETE",
    headers: dailyHeaders(config.apiKey),
  }).catch(() => null);
}

type CallSessionRow = {
  id: string;
  channelId: string;
  companyId: string | null;
  roomName: string;
  roomUrl: string;
  startedById: string;
  shareToken: string | null;
  createdAt: Date;
  expiresAt: Date;
};

/* ------------------------------------------------------------------ */
/* Guest meeting links                                                 */
/*                                                                     */
/* Every live call has a share token: /join/<token> lets a guest with  */
/* the link type their name and join the same Daily room — no Ulo      */
/* account, no Ulo session. The token is stored RAW in the CallSession */
/* row (a deliberate tradeoff, documented in the README): the row is   */
/* server-only, the token is only ever returned to authenticated       */
/* channel members, and it dies with the call (row deleted on end,     */
/* useless after the ~2h expiry). Guests receive only a Daily meeting  */
/* token minted for the room — never any Ulo credential.               */
/* ------------------------------------------------------------------ */

const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,80}$/;

function newShareToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sharePathForToken(shareToken: string): string {
  return `/join/${shareToken}`;
}

/** Return the session's share token, generating + saving one if missing. */
async function ensureShareToken(session: CallSessionRow): Promise<string> {
  if (session.shareToken) return session.shareToken;
  const shareToken = newShareToken();
  await getPrisma().callSession.update({
    where: { id: session.id },
    data: { shareToken },
  });
  session.shareToken = shareToken;
  return shareToken;
}

async function startedByName(startedById: string): Promise<string> {
  const user = await getPrisma().user.findUnique({
    where: { id: startedById },
    select: { name: true },
  });
  return user?.name ?? "A teammate";
}

async function deleteCallSession(id: string): Promise<void> {
  await getPrisma().callSession.deleteMany({ where: { id } });
}

/** The channel's live session, or null. Expired rows are cleaned up here. */
async function liveCallSession(channelId: string): Promise<CallSessionRow | null> {
  const session = await getPrisma().callSession.findUnique({ where: { channelId } });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await deleteCallSession(session.id);
    return null;
  }
  return session;
}

export type ChannelCallJoin = {
  roomName: string;
  roomUrl: string;
  token: string;
  joinUrl: string;
  sharePath: string;
  startedByName: string;
  createdAt: string;
};

export type ChannelCallJoinResult =
  | { status: "ok"; call: ChannelCallJoin }
  | { status: "unconfigured" }
  | { status: "error" };

/**
 * Join the channel's live call, or start it if nobody has yet.
 * Either way the caller lands in the channel's one shared Daily room.
 */
export async function joinOrStartChannelCall(input: {
  channelId: string;
  companyId: string | null;
  userId: string;
  userName: string;
}): Promise<ChannelCallJoinResult> {
  const config = await getDailyConfig();
  if (!config) return { status: "unconfigured" };
  const prisma = getPrisma();

  const existing = await liveCallSession(input.channelId);
  if (existing) {
    const token = await createDailyToken(config, {
      roomName: existing.roomName,
      userId: input.userId,
      userName: input.userName,
      expiresAt: Math.floor(existing.expiresAt.getTime() / 1000),
    });
    if (token) {
      return {
        status: "ok",
        call: {
          roomName: existing.roomName,
          roomUrl: existing.roomUrl,
          token,
          joinUrl: `${existing.roomUrl}?t=${token}`,
          sharePath: sharePathForToken(await ensureShareToken(existing)),
          startedByName: await startedByName(existing.startedById),
          createdAt: existing.createdAt.toISOString(),
        },
      };
    }
    // Token failed — if the room itself is gone, clear the stale session
    // and fall through to start a fresh call. Otherwise it is a real error.
    if ((await dailyRoomStatus(config, existing.roomName)) !== 404) {
      return { status: "error" };
    }
    await deleteCallSession(existing.id);
  }

  const created = await createDailyRoom(config, input.channelId);
  if (!created) return { status: "error" };

  let session: CallSessionRow;
  try {
    session = await prisma.callSession.create({
      data: {
        id: `call-${randomUUID()}`,
        channelId: input.channelId,
        companyId: input.companyId,
        roomName: created.roomName,
        roomUrl: created.roomUrl,
        startedById: input.userId,
        shareToken: newShareToken(),
        createdAt: new Date(),
        expiresAt: new Date(created.expiresAt * 1000),
      },
    });
  } catch {
    // Someone else started the call in the same moment — join theirs and
    // drop the room we just made so it does not linger.
    await deleteDailyRoom(config, created.roomName);
    const winner = await liveCallSession(input.channelId);
    if (!winner) return { status: "error" };
    const token = await createDailyToken(config, {
      roomName: winner.roomName,
      userId: input.userId,
      userName: input.userName,
      expiresAt: Math.floor(winner.expiresAt.getTime() / 1000),
    });
    if (!token) return { status: "error" };
    return {
      status: "ok",
      call: {
        roomName: winner.roomName,
        roomUrl: winner.roomUrl,
        token,
        joinUrl: `${winner.roomUrl}?t=${token}`,
        sharePath: sharePathForToken(await ensureShareToken(winner)),
        startedByName: await startedByName(winner.startedById),
        createdAt: winner.createdAt.toISOString(),
      },
    };
  }

  const token = await createDailyToken(config, {
    roomName: session.roomName,
    userId: input.userId,
    userName: input.userName,
    expiresAt: created.expiresAt,
  });
  if (!token) {
    // Do not leave a session pointing at a room nobody can join.
    await deleteDailyRoom(config, session.roomName);
    await deleteCallSession(session.id);
    return { status: "error" };
  }
  return {
    status: "ok",
    call: {
      roomName: session.roomName,
      roomUrl: session.roomUrl,
      token,
      joinUrl: `${session.roomUrl}?t=${token}`,
      sharePath: sharePathForToken(await ensureShareToken(session)),
      startedByName: input.userName,
      createdAt: session.createdAt.toISOString(),
    },
  };
}

export type ActiveChannelCall = {
  startedByName: string;
  createdAt: string;
  mine: boolean;
  /** Guest meeting link path (/join/<token>) — only ever returned to
   *  authenticated channel members, via the calls GET route's access check. */
  sharePath: string | null;
};

/** Live-call state for the UI: is a call running in this channel, and whose? */
export async function getChannelCallState(input: {
  channelId: string;
  userId: string;
}): Promise<{ configured: boolean; activeCall: ActiveChannelCall | null }> {
  const configured = await callsConfigured();
  const session = await liveCallSession(input.channelId);
  if (!session) return { configured, activeCall: null };
  return {
    configured,
    activeCall: {
      startedByName: await startedByName(session.startedById),
      createdAt: session.createdAt.toISOString(),
      mine: session.startedById === input.userId,
      sharePath: session.shareToken ? sharePathForToken(session.shareToken) : null,
    },
  };
}

export type EndChannelCallResult =
  | { status: "ended" }
  | { status: "none" }
  | { status: "forbidden" };

/**
 * End the channel's call for everyone: delete the Daily room and the
 * session row. Only the person who started the call, or an admin/manager,
 * may end it. (Leaving your own panel never calls this.)
 */
export async function endChannelCall(input: {
  channelId: string;
  userId: string;
  userRole: string;
}): Promise<EndChannelCallResult> {
  const session = await liveCallSession(input.channelId);
  if (!session) return { status: "none" };
  const allowed =
    session.startedById === input.userId || input.userRole === "admin" || input.userRole === "manager";
  if (!allowed) return { status: "forbidden" };

  const config = await getDailyConfig();
  if (config) await deleteDailyRoom(config, session.roomName);
  await deleteCallSession(session.id);
  return { status: "ended" };
}

/* ------------------------------------------------------------------ */
/* Guest access via meeting link                                       */
/* ------------------------------------------------------------------ */

async function liveCallSessionByShareToken(shareToken: string): Promise<CallSessionRow | null> {
  if (!SHARE_TOKEN_PATTERN.test(shareToken)) return null;
  const session = await getPrisma().callSession.findFirst({ where: { shareToken } });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await deleteCallSession(session.id);
    return null;
  }
  return session;
}

export type GuestCallLookup =
  | { status: "active"; startedByName: string }
  | { status: "inactive" }
  | { status: "unconfigured" };

/** For the public /join/<token> page: is this meeting link live? */
export async function getGuestCallLookup(shareToken: string): Promise<GuestCallLookup> {
  const session = await liveCallSessionByShareToken(shareToken);
  if (!session) return { status: "inactive" };
  if (!(await getDailyConfig())) return { status: "unconfigured" };
  return { status: "active", startedByName: await startedByName(session.startedById) };
}

export type GuestCallJoinResult =
  | { status: "ok"; joinUrl: string; roomName: string; roomUrl: string }
  | { status: "inactive" }
  | { status: "unconfigured" }
  | { status: "error" };

/**
 * Mint a Daily meeting token for a guest: same room as the team call,
 * display name "<name> (guest)", a random guest user id, never an owner.
 * Creates no Ulo account and no Ulo session — the guest's only credential
 * is the short-lived Daily token itself.
 */
export async function joinGuestCall(input: {
  shareToken: string;
  name: string;
}): Promise<GuestCallJoinResult> {
  const session = await liveCallSessionByShareToken(input.shareToken);
  if (!session) return { status: "inactive" };
  const config = await getDailyConfig();
  if (!config) return { status: "unconfigured" };

  // If the Daily room is already gone, the link is dead — clean up so the
  // team side also stops showing the call as live.
  if ((await dailyRoomStatus(config, session.roomName)) === 404) {
    await deleteCallSession(session.id);
    return { status: "inactive" };
  }

  const token = await createDailyToken(config, {
    roomName: session.roomName,
    userId: `guest-${randomUUID()}`,
    userName: `${input.name} (guest)`,
    expiresAt: Math.floor(session.expiresAt.getTime() / 1000),
  });
  if (!token) return { status: "error" };
  return {
    status: "ok",
    joinUrl: `${session.roomUrl}?t=${token}`,
    roomName: session.roomName,
    roomUrl: session.roomUrl,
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
