import { NextRequest } from "next/server";
import { fail, guard, json, readJson, validationFail } from "@/lib/http";
import { getServiceClient } from "@/lib/supabase/admin";
import { createBooking } from "@/lib/booking-service";
import { bookingSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = guard(req, "book", 5, 10 * 60_000);
  if (blocked) return blocked;
  const body = await readJson(req);
  if (body === null) return fail("invalid_json", 400);
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  let result;
  try {
    result = await createBooking(getServiceClient(), parsed.data);
  } catch {
    return fail("booking_failed", 503);
  }
  if (!result.ok) {
    switch (result.error) {
      case "slot_taken":
      case "slot_unavailable": return fail("slot_taken", 409);
      case "invalid_slot": return fail("invalid_slot", 422);
      default: return fail("booking_failed", 503);
    }
  }
  // Reference and one-time management token are returned only after the DB save succeeded.
  return json({ ok: true, reference: result.reference, token: result.token }, 201);
}
