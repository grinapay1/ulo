import { headers } from "next/headers";
import { verifyPassword } from "@/lib/password";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { getUserByEmail, recordLogin } from "@/lib/store";
import { loc } from "@/lib/i18n/server";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; password?: string; remember?: boolean }
    | null;

  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const remember = Boolean(body?.remember);

  if (!email || !password) {
    return Response.json({ error: await loc("Email and password are required.") }, { status: 400 });
  }

  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headerStore.get("x-real-ip") || "local";
  const rateKey = `login:${ip}:${email}`;
  const limited = checkRateLimit(rateKey, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limited.ok) {
    return Response.json(
      { error: `Too many sign-in attempts. Try again in ${limited.retryAfterSeconds} seconds.` },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds ?? 60) } },
    );
  }

  const user = await getUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: await loc("Invalid credentials.") }, { status: 401 });
  }
  if (user.status === "disabled") {
    return Response.json({ error: await loc("This account is disabled.") }, { status: 403 });
  }

  resetRateLimit(rateKey);
  await recordLogin(user.id, user.companyId);
  const token = await createSessionToken(user.id, user.role, remember);
  const response = Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const secure =
    forwardedProto?.split(",")[0]?.trim() === "https" || new URL(request.url).protocol === "https:";
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${remember ? "; Max-Age=2592000" : ""}${
      secure ? "; Secure" : ""
    }`,
  );
  return response;
}
