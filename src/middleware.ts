import { type NextRequest, NextResponse } from "next/server";

export interface CheckAdminAccessOptions {
  pathname: string;
  sessionToken?: string | null;
  hasAuthHeader?: boolean;
}

export function checkAdminAccess(options: CheckAdminAccessOptions): {
  allowed: boolean;
  redirectUrl?: string;
} {
  const { pathname, sessionToken, hasAuthHeader } = options;

  if (!pathname.startsWith("/admin")) {
    return { allowed: true };
  }

  if (sessionToken || hasAuthHeader) {
    return { allowed: true };
  }

  return { allowed: false, redirectUrl: "/login" };
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  const hasAuthHeader = Boolean(request.headers.get("authorization")?.startsWith("Bearer "));

  const access = checkAdminAccess({
    pathname,
    sessionToken,
    hasAuthHeader,
  });

  if (!access.allowed && access.redirectUrl) {
    const loginUrl = new URL(access.redirectUrl, request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
