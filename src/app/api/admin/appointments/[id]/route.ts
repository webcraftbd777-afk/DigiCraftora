import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdmin } from "@/lib/admin-auth";
import { adminReschedule, adminTransition } from "@/lib/booking-service";
import { getServiceClient } from "@/lib/supabase/admin";
import { adminActionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

const STATUS_FOR: Record<string, number> = {
  not_found: 404, invalid_status: 409, slot_taken: 409, slot_unavailable: 409, invalid_slot: 422, db_error: 503,
};

export const PATCH = withAdmin<Ctx>(async (req, auth, ctx) => {
  const id = z.string().uuid().safeParse(ctx.params.id);
  if (!id.success) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 }); }
  // `confirm: true` is required server-side, so a status change can never happen by accident.
  const parsed = adminActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });

  const db = getServiceClient();
  const a = parsed.data;
  const res = a.action === "reschedule"
    ? await adminReschedule(db, id.data, a.date, a.time, auth.userId)
    : await adminTransition(db, id.data, a.action, auth.userId);
  if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: STATUS_FOR[res.error] ?? 500 });
  return NextResponse.json({ ok: true });
}, { mutating: true });
