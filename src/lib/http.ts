import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "./rate-limit";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function fail(error: string, status: number) {
  return json({ ok: false, error }, status);
}

/** Basic CSRF defence for cookie-authenticated or state-changing requests. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; cookies are SameSite=Lax anyway
  try {
    return new URL(origin).host === (req.headers.get("host") ?? new URL(req.url).host);
  } catch { return false; }
}

/** Returns an error response if blocked, otherwise null. */
export function guard(req: Request, scope: string, limit: number, windowMs: number) {
  if (!sameOrigin(req)) return fail("forbidden", 403);
  if (!rateLimit(`${scope}:${clientIp(req)}`, limit, windowMs)) return fail("rate_limited", 429);
  return null;
}

export async function readJson(req: Request): Promise<unknown | null> {
  try { return await req.json(); } catch { return null; }
}

import type { ZodError } from "zod";
export function fieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
export function validationFail(err: ZodError) {
  return json({ ok: false, error: "validation", fields: fieldErrors(err) }, 400);
}

export function credsFromRequest(req: Request): { token?: string; email?: string } {
  const token = req.headers.get("x-booking-token") ?? undefined;
  const email = req.headers.get("x-booking-email") ?? undefined;
  return { token, email };
}
