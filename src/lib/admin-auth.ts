import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAnonClient, getServiceClient } from "./supabase/admin";

export const AT_COOKIE = "dc_at";
export const RT_COOKIE = "dc_rt";

const base = () => ({
  httpOnly: true, sameSite: "lax" as const, path: "/",
  secure: process.env.NODE_ENV === "production",
});

export function setSessionCookies(res: NextResponse, s: { access_token: string; refresh_token: string; expires_in?: number }) {
  res.cookies.set(AT_COOKIE, s.access_token, { ...base(), maxAge: s.expires_in ?? 3600 });
  res.cookies.set(RT_COOKIE, s.refresh_token, { ...base(), maxAge: 60 * 60 * 24 * 7 });
}
export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(AT_COOKIE, "", { ...base(), maxAge: 0 });
  res.cookies.set(RT_COOKIE, "", { ...base(), maxAge: 0 });
}

type Refreshed = { access_token: string; refresh_token: string; expires_in?: number };
export type AdminAuth =
  | { ok: true; userId: string; email?: string; refreshed?: Refreshed }
  | { ok: false; status: 401 | 403 | 503 };

/** Verifies the session cookie with Supabase Auth AND checks admin_users on the server. */
export async function verifyAdmin(req: NextRequest): Promise<AdminAuth> {
  const at = req.cookies.get(AT_COOKIE)?.value;
  const rt = req.cookies.get(RT_COOKIE)?.value;
  if (!at && !rt) return { ok: false, status: 401 };
  try {
    const db = getServiceClient();
    let userId: string | undefined, email: string | undefined;
    let refreshed: Refreshed | undefined;
    if (at) {
      const { data, error } = await db.auth.getUser(at);
      if (!error && data.user) { userId = data.user.id; email = data.user.email ?? undefined; }
    }
    if (!userId && rt) {
      const { data, error } = await getAnonClient().auth.refreshSession({ refresh_token: rt });
      if (!error && data.session && data.user) {
        userId = data.user.id; email = data.user.email ?? undefined;
        refreshed = { access_token: data.session.access_token, refresh_token: data.session.refresh_token, expires_in: data.session.expires_in };
      }
    }
    if (!userId) return { ok: false, status: 401 };
    const { data: row, error } = await db.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
    if (error) return { ok: false, status: 503 };
    if (!row) return { ok: false, status: 403 };
    return { ok: true, userId, email, refreshed };
  } catch {
    return { ok: false, status: 503 };
  }
}

/** Wrap a handler so every admin endpoint enforces authentication, authorization and same-origin. */
export function withAdmin<C>(
  handler: (req: NextRequest, auth: { userId: string; email?: string }, ctx: C) => Promise<NextResponse>,
  opts: { mutating?: boolean } = {},
) {
  return async (req: NextRequest, ctx: C): Promise<NextResponse> => {
    if (opts.mutating) {
      const origin = req.headers.get("origin");
      if (origin) {
        let ok = false;
        try { ok = new URL(origin).host === req.headers.get("host"); } catch { ok = false; }
        if (!ok) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
      }
    }
    const auth = await verifyAdmin(req);
    if (!auth.ok) {
      const error = auth.status === 401 ? "unauthorized" : auth.status === 403 ? "forbidden" : "server_error";
      return NextResponse.json({ ok: false, error }, { status: auth.status, headers: { "Cache-Control": "no-store" } });
    }
    const res = await handler(req, { userId: auth.userId, email: auth.email }, ctx);
    if (auth.refreshed) setSessionCookies(res, auth.refreshed);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
}
