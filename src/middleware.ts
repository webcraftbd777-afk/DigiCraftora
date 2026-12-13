import { NextResponse, type NextRequest } from "next/server";

/**
 * Light gate for the admin UI: no session cookie -> login page. This is only a UX redirect.
 * Real authentication and authorization are enforced server-side on every /api/admin route.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin" || pathname === "/admin/" || pathname === "/control-center" || pathname.startsWith("/control-center/")) {
    if (!req.cookies.get("dc_at") && !req.cookies.get("dc_rt")) {
      return NextResponse.redirect(new URL(`/admin/login?next=${encodeURIComponent(pathname)}`, req.url));
    }
  }
  return NextResponse.next();
}
export const config = { matcher: ["/admin", "/admin/", "/control-center/:path*"] };
