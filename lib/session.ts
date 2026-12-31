import "server-only";

import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { getUserById, touchPresence } from "@/lib/store";
import type { Role, SessionUser } from "@/lib/types";

export const SESSION_COOKIE = "ulo_session";

type SessionPayload = {
  sub: string;
  role: Role;
  iat?: number;
};

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: string, role: Role, remember: boolean) {
  const expiresIn = remember ? "30d" : "12h";
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

async function requestIsHttps() {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-proto");
  return forwarded?.split(",")[0]?.trim() === "https";
}

export async function setSessionCookie(token: string, remember: boolean) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await requestIsHttps(),
    path: "/",
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function readSessionPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      iat: typeof payload.iat === "number" ? payload.iat : undefined,
    };
  } catch {
    return null;
  }
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const payload = await readSessionPayload();
  if (!payload) return null;

  const user = await getUserById(payload.sub);
  if (!user || user.status === "disabled") return null;

  if (user.passwordChangedAt && payload.iat) {
    const changedAt = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
    if (payload.iat < changedAt) return null;
  }

  await touchPresence(user.id, user.lastSeenAt);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title,
    department: user.department,
    status: user.status,
    permissions: user.permissions,
    companyId: user.companyId ?? null,
  };
});

export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}
