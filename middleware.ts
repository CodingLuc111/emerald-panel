import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = [
  "/dashboard",
  "/logs",
  "/remote",
  "/build",
  "/socials",
  "/accounts",
  "/support",
  "/settings",
  "/admin",
];

const SESSION_COOKIES = ["emerald.session", "__Secure-emerald.session", "authjs.session-token"];

/**
 * Cheap gate: the cookie is checked for presence here and fully verified in the panel layout
 * (requireUser), which can reach the database. This keeps middleware on the Edge runtime.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasCookie = SESSION_COOKIES.some((name) => Boolean(req.cookies.get(name)?.value));
  const isProtected = protectedPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isProtected && !hasCookie) {
    const url = new URL("/login", req.url);
    const next = pathname + req.nextUrl.search;
    if (next !== "/dashboard") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/logs/:path*",
    "/remote/:path*",
    "/build/:path*",
    "/socials/:path*",
    "/accounts/:path*",
    "/support/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
