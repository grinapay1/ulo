import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "ulo_session";
const PUBLIC_PATHS = new Set(["/login", "/forgot-password", "/set-password", "/setup/daily-key"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  // /join/<token> is the public guest meeting-link page (token in the path).
  const isPublic = PUBLIC_PATHS.has(pathname) || pathname.startsWith("/join/");
  const isApi = pathname.startsWith("/api/");

  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasSession ? "/dashboard" : "/login", request.url));
  }

  if (!hasSession && !isPublic && !isApi) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Do not bounce public routes to /dashboard based on cookie presence alone.
  // Cookie may be expired/invalid; login pages verify the session for real.

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|apple-icon.png|.*\\..*).*)"],
};
