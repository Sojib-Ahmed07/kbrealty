// src/proxy.js
// Runs before /admin pages: no login cookie → straight to the login page (the real check of the session and the
// user's role happens in the admin layout and in every admin action, see src/lib/auth/session.js).
import { NextResponse } from "next/server";

export function proxy(request) {
  if (!request.cookies.has("kb_admin")) {
    const url = new URL("/kb-admin", request.url);
    const path = request.nextUrl.pathname + request.nextUrl.search;
    if (path !== "/admin" && path !== "/admin/dashboard") url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
