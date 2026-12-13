import { NextRequest } from "next/server";
import { fail, guard, json } from "@/lib/http";
import { getServiceClient } from "@/lib/supabase/admin";
import { getAvailableSlots } from "@/lib/booking-service";
import { isValidDateString } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = guard(req, "slots", 60, 60_000);
  if (blocked) return blocked;
  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!isValidDateString(date)) return fail("invalid_date", 400);
  try {
    const slots = await getAvailableSlots(getServiceClient(), date);
    // Minimum necessary: only the labels the form needs.
    return json({ ok: true, date, slots: slots.map((s) => ({ time: s.startTime, end: s.endTime })) });
  } catch {
    return fail("server_error", 503);
  }
}
