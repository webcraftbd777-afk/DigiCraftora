import { NextRequest } from "next/server";
import { credsFromRequest, fail, guard, json, validationFail } from "@/lib/http";
import { getServiceClient } from "@/lib/supabase/admin";
import { findOwnedBooking, toPublic } from "@/lib/booking-service";
import { lookupSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = guard(req, "lookup", 20, 10 * 60_000);
  if (blocked) return blocked;
  const parsed = lookupSchema.safeParse({ ref: req.nextUrl.searchParams.get("ref") ?? "", ...credsFromRequest(req) });
  if (!parsed.success) return validationFail(parsed.error);
  try {
    const row = await findOwnedBooking(getServiceClient(), parsed.data.ref, parsed.data);
    // Same response whether the reference is unknown or the credentials are wrong.
    if (!row) return fail("not_found", 404);
    return json({ ok: true, booking: toPublic(row) });
  } catch {
    return fail("server_error", 503);
  }
}
