import { z } from "zod";
import { joinGuestCall } from "@/lib/calls";
import { loc } from "@/lib/i18n/server";

/**
 * Public guest join for Ulo meeting links (POST /api/public/call-join).
 *
 * A guest holding a live call's /join/<token> link posts their display
 * name here and gets back a Daily meeting URL + token for the SAME room
 * the team is in. This route deliberately does NOT authenticate and
 * never sets an Ulo session cookie: the guest's only credential is the
 * short-lived Daily token. Validation is strict (zod) and attempts are
 * rate-limited per IP + token (simple in-memory window — enough for a
 * link that lives at most ~2 hours).
 */

const joinSchema = z.object({
  token: z
    .string()
    .min(32)
    .max(80)
    .regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().trim().min(1).max(60),
});

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_ATTEMPTS;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as unknown;
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: await loc("Please provide the meeting link token and your name (1–60 characters).") },
      { status: 400 },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`${ip}:${parsed.data.token}`)) {
    return Response.json(
      { error: await loc("Too many join attempts. Please wait a few minutes and try again.") },
      { status: 429 },
    );
  }

  const result = await joinGuestCall({
    shareToken: parsed.data.token,
    name: parsed.data.name,
  });
  if (result.status === "inactive") {
    return Response.json(
      { error: await loc("This meeting link is no longer active."), inactive: true },
      { status: 410 },
    );
  }
  if (result.status === "unconfigured") {
    return Response.json(
      { error: await loc("Team calls are not connected yet."), configured: false },
      { status: 503 },
    );
  }
  if (result.status !== "ok") {
    return Response.json(
      { error: await loc("The call provider could not admit you to the meeting. Please try again.") },
      { status: 502 },
    );
  }
  return Response.json({
    joinUrl: result.joinUrl,
    roomName: result.roomName,
    roomUrl: result.roomUrl,
  });
}
