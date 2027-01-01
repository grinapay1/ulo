"use server";

import { z } from "zod";
import { dailySetupStillValid, saveDailyKeyFromSetup } from "@/lib/calls";
import type { AuthFormState } from "@/lib/actions/auth";
import { loc } from "@/lib/i18n/server";

const dailyKeySchema = z.object({
  token: z.string().min(1),
  apiKey: z
    .string()
    .trim()
    .min(20, "That does not look like a Daily API key — paste the full key."),
});

/**
 * One-time Daily key setup. The token was generated on the server at deploy
 * time; only its SHA-256 hash is stored. Saving the key burns the token, so
 * the /setup/daily-key page is gone afterwards. The key is stored in the
 * server-side settings store and is never returned or rendered anywhere.
 */
export async function saveDailyKeyAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = dailyKeySchema.safeParse({
    token: String(formData.get("token") ?? ""),
    apiKey: String(formData.get("apiKey") ?? ""),
  });
  if (!parsed.success) {
    return { error: await loc(parsed.error.issues[0]?.message ?? "Check the key and try again.") };
  }

  if (!(await dailySetupStillValid(parsed.data.token))) {
    return {
      error:
        "This setup link has expired or was already used. Ask for a fresh one-time setup link.",
    };
  }

  const saved = await saveDailyKeyFromSetup(parsed.data.token, parsed.data.apiKey);
  if (!saved) {
    return {
      error:
        "This setup link has expired or was already used. Ask for a fresh one-time setup link.",
    };
  }

  return {
    success:
      "Daily is connected. Team calls are on — the Start call button in chat now starts a real call. This setup page is now closed.",
  };
}
