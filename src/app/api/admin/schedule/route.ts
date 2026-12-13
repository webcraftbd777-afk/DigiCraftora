import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/admin-auth";
import { loadSettingsAndHours } from "@/lib/booking-service";
import { getServiceClient } from "@/lib/supabase/admin";
import { scheduleUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = withAdmin(async () => {
  const db = getServiceClient();
  try {
    const { settings, hours } = await loadSettingsAndHours(db);
    const { data, error } = await db.from("blocked_slots").select("id,start_at,end_at,reason")
      .gt("end_at", new Date(Date.now() - 86400_000).toISOString()).order("start_at");
    if (error) throw new Error("db_error");
    return NextResponse.json({ ok: true, settings, hours, blocked: data ?? [] });
  } catch {
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });
  }
});

export const PATCH = withAdmin(async (req) => {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 }); }
  const parsed = scheduleUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });
  const db = getServiceClient();
  const { settings, hours } = parsed.data;
  if (settings) {
    const { error } = await db.from("booking_settings").update({
      slot_minutes: settings.slotMinutes, buffer_minutes: settings.bufferMinutes,
      min_notice_hours: settings.minNoticeHours, max_advance_days: settings.maxAdvanceDays,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (error) return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });
  }
  if (hours) {
    const { error } = await db.from("business_hours").upsert(hours.map((h) => ({
      weekday: h.weekday, is_open: h.isOpen, opening_time: h.opening, closing_time: h.closing,
    })));
    if (error) return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}, { mutating: true });
