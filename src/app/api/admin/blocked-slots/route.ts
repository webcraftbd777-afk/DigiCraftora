import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/admin-auth";
import { loadSettingsAndHours } from "@/lib/booking-service";
import { getServiceClient } from "@/lib/supabase/admin";
import { addDays, zonedToUtc } from "@/lib/time";
import { blockedSlotSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const POST = withAdmin(async (req) => {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 }); }
  const parsed = blockedSlotSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });
  const db = getServiceClient();
  try {
    const { settings } = await loadSettingsAndHours(db);
    const tz = settings.timezone, v = parsed.data;
    let start: Date, end: Date;
    if (v.type === "date") { start = zonedToUtc(v.date, "00:00", tz); end = zonedToUtc(addDays(v.date, 1), "00:00", tz); }
    else if (v.type === "period") { start = zonedToUtc(v.startDate, "00:00", tz); end = zonedToUtc(addDays(v.endDate, 1), "00:00", tz); }
    else { start = zonedToUtc(v.date, v.startTime, tz); end = zonedToUtc(v.date, v.endTime, tz); }
    const { data, error } = await db.from("blocked_slots")
      .insert({ start_at: start.toISOString(), end_at: end.toISOString(), reason: v.reason || null })
      .select("id,start_at,end_at,reason").single();
    if (error) throw new Error("db_error");
    return NextResponse.json({ ok: true, blocked: data }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });
  }
}, { mutating: true });
