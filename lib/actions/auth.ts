"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword, hashPassword } from "@/lib/password";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import {
  clearSessionCookie,
  createSessionToken,
  requireSessionUser,
  setSessionCookie,
} from "@/lib/session";
import { hashInviteToken, inviteStillValid } from "@/lib/invite";
import {
  getUserByEmail,
  getUserById,
  getUserByInviteTokenHash,
  recordLogin,
  updateUserRecord,
} from "@/lib/store";

import { loc } from "@/lib/i18n/server";

export type AuthFormState = {
  error?: string;
  success?: string;
} | undefined;

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});

async function loginRateLimitKey(email: string) {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headerStore.get("x-real-ip") || "local";
  return `login:${ip}:${email}`;
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    remember: formData.get("remember") === "on",
  });

  if (!parsed.success) {
    return { error: await loc(parsed.error.issues[0]?.message ?? "Check your details and try again.") };
  }

  const email = parsed.data.email.toLowerCase();
  const rateKey = await loginRateLimitKey(email);
  const limited = checkRateLimit(rateKey, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limited.ok) {
    return {
      error: await loc("Too many sign-in attempts. Try again in {seconds} seconds.", { seconds: limited.retryAfterSeconds ?? 60 }),
    };
  }

  const user = await getUserByEmail(email);

  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: await loc("Those sign-in details do not match a staff account.") };
  }

  if (user.status === "disabled") {
    return { error: await loc("This account is disabled. Ask an admin for help.") };
  }

  resetRateLimit(rateKey);
  await recordLogin(user.id, user.companyId);
  const token = await createSessionToken(user.id, user.role, parsed.data.remember);
  await setSessionCookie(token, parsed.data.remember);
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { error: await loc("Enter the work email for your account.") };
  }

  return {
    success:
      "If that email belongs to a Grina staff account, an admin can reset the password from People. Ask your manager or an admin to help you back in.",
  };
}

const setPasswordSchema = z
  .object({
    token: z.string().min(10, "This invite link is not complete."),
    newPassword: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string().min(8, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The passwords do not match.",
  });

export async function setPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = setPasswordSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) {
    return { error: await loc(parsed.error.issues[0]?.message ?? "Check the password fields.") };
  }

  const user = await getUserByInviteTokenHash(hashInviteToken(parsed.data.token));
  if (!user || !inviteStillValid(user)) {
    return {
      error:
        "This invite link has expired or was already used. Ask your admin to send you a new invite from People.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const now = new Date();
  await updateUserRecord(user.id, {
    passwordHash,
    passwordChangedAt: now,
    status: "active",
    inviteTokenUsedAt: now,
    inviteTokenHash: null,
    inviteTokenExpiresAt: null,
  });

  return { success: "Your password is set. You can now sign in to Ulo." };
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string().min(8, "Confirm the new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The new passwords do not match.",
  });

export async function changePasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const session = await requireSessionUser();
  const parsed = passwordSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return { error: await loc(parsed.error.issues[0]?.message ?? "Check the password fields.") };
  }

  const user = await getUserById(session.id);
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return { error: await loc("Your current password is incorrect.") };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const changedAt = new Date();
  await updateUserRecord(session.id, {
    passwordHash,
    passwordChangedAt: changedAt,
  });

  const token = await createSessionToken(session.id, session.role, false);
  await setSessionCookie(token, false);

  return { success: "Your password has been updated." };
}
