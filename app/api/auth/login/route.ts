import { verifyPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { readDatabase } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; password?: string; remember?: boolean }
    | null;

  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const remember = Boolean(body?.remember);

  if (!email || !password) {
    return Response.json({ error: "Email and password are required." }, { status: 400 });
  }

  const db = await readDatabase();
  const user = db.users.find((item) => item.email.toLowerCase() === email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: "Invalid credentials." }, { status: 401 });
  }
  if (user.status === "disabled") {
    return Response.json({ error: "This account is disabled." }, { status: 403 });
  }

  const token = await createSessionToken(user.id, user.role, remember);
  const response = Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
  const forwarded = request.headers.get("x-forwarded-proto");
  const secure =
    forwarded?.split(",")[0]?.trim() === "https" || new URL(request.url).protocol === "https:";
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${remember ? "; Max-Age=2592000" : ""}${
      secure ? "; Secure" : ""
    }`,
  );
  return response;
}
