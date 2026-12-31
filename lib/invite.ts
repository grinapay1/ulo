import "server-only";

import { createHash, randomBytes } from "crypto";

export const INVITE_TTL_DAYS = 7;

export function createInviteToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteExpiry(from = new Date()) {
  const expires = new Date(from);
  expires.setDate(expires.getDate() + INVITE_TTL_DAYS);
  return expires;
}

export function appBaseUrl() {
  return (process.env.ULO_BASE_URL || "https://ulo.grinapay.eu").replace(/\/$/, "");
}

export function setPasswordLink(token: string) {
  return `${appBaseUrl()}/set-password?token=${encodeURIComponent(token)}`;
}

export function inviteStillValid(user: {
  inviteTokenHash: string | null;
  inviteTokenExpiresAt: string | null;
  inviteTokenUsedAt: string | null;
  status: string;
}) {
  if (!user.inviteTokenHash || user.inviteTokenUsedAt) return false;
  if (user.status === "disabled") return false;
  if (!user.inviteTokenExpiresAt) return false;
  return new Date(user.inviteTokenExpiresAt).getTime() > Date.now();
}
