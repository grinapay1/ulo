"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword, hashPassword } from "@/lib/password";
import {
  clearSessionCookie,
  createSessionToken,
  requireSessionUser,
  setSessionCookie,
} from "@/lib/session";
import { readDatabase, timestamp, updateDatabase } from "@/lib/store";

export type AuthFormState = {
  error?: string;
  success?: string;
} | undefined;

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});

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
    return { error: parsed.error.issues[0]?.message ?? "Check your details and try again." };
  }

  const email = parsed.data.email.toLowerCase();
  const db = await readDatabase();
  const user = db.users.find((item) => item.email.toLowerCase() === email);

  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Those sign-in details do not match a staff account." };
  }

  if (user.status === "disabled") {
    return { error: "This account is disabled. Ask an admin for help." };
  }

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
    return { error: "Enter the work email for your account." };
  }

  return {
    success:
      "If that email belongs to a Grina staff account, an admin can reset the password from People. Ask your manager or an admin to help you back in.",
  };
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
    return { error: parsed.error.issues[0]?.message ?? "Check the password fields." };
  }

  const db = await readDatabase();
  const user = db.users.find((item) => item.id === session.id);
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return { error: "Your current password is incorrect." };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await updateDatabase((store) => {
    const target = store.users.find((item) => item.id === session.id);
    if (target) {
      target.passwordHash = passwordHash;
      target.updatedAt = timestamp();
    }
  });

  return { success: "Your password has been updated." };
}
