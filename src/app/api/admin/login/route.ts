import { NextRequest, NextResponse } from "next/server";
import { setSessionCookies } from "@/lib/admin-auth";
import { fail, guard, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getAnonClient, getServiceClient } from "@/lib/supabase/admin";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = guard(req, "login", 8, 15 * 60_000);
  if (blocked) return blocked;
  const body = await readJson(req);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return fail("invalid_credentials", 400);
  const { email, password } = parsed.data;
  // Per-account limit as well, so distributed guessing against one address is slowed down.
  if (!rateLimit(`login-acct:${email.toLowerCase()}`, 8, 15 * 60_000)) return fail("rate_limited", 429);

  try {
    const { data, error } = await getAnonClient().auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) return fail("invalid_credentials", 401);
    const { data: row, error: e2 } = await getServiceClient()
      .from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (e2) return fail("server_error", 503);
    // Same message as a wrong password: do not reveal which accounts exist or are admins.
    if (!row) return fail("invalid_credentials", 401);
    const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    setSessionCookies(res, data.session);
    return res;
  } catch {
    return fail("server_error", 503);
  }
}
