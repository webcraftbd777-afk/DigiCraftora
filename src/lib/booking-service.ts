import type { SupabaseClient } from "@supabase/supabase-js";
import { OCCUPYING_STATUSES, type Status } from "@/config/site";
import { generateBookingReference, generateManagementToken, hashToken, safeEqual } from "./reference";
import { computeSlots, type Hours, type Interval, type Settings, type Slot } from "./slots";
import { addDays, zonedToUtc } from "./time";
import type { BookingInput } from "./validation";

export type ScheduleContext = { settings: Settings; hours: Hours[]; occupied: Interval[]; blocked: Interval[] };

type SettingsRow = { timezone: string; slot_minutes: number; buffer_minutes: number; min_notice_hours: number; max_advance_days: number };
type HoursRow = { weekday: number; is_open: boolean; opening_time: string; closing_time: string };

export function mapSettings(r: SettingsRow): Settings {
  return {
    timezone: r.timezone, slotMinutes: r.slot_minutes, bufferMinutes: r.buffer_minutes,
    minNoticeHours: r.min_notice_hours, maxAdvanceDays: r.max_advance_days,
  };
}
export function mapHours(rows: HoursRow[]): Hours[] {
  return rows.map((h) => ({
    weekday: h.weekday, isOpen: h.is_open, opening: h.opening_time.slice(0, 5), closing: h.closing_time.slice(0, 5),
  }));
}

export async function loadSettingsAndHours(db: SupabaseClient) {
  const [s, h] = await Promise.all([
    db.from("booking_settings").select("*").eq("id", 1).single(),
    db.from("business_hours").select("*").order("weekday"),
  ]);
  if (s.error || !s.data) throw new Error("db_error");
  if (h.error || !h.data) throw new Error("db_error");
  return { settings: mapSettings(s.data as SettingsRow), hours: mapHours(h.data as HoursRow[]) };
}

export async function loadContext(db: SupabaseClient, date: string, excludeId?: string): Promise<ScheduleContext> {
  const { settings, hours } = await loadSettingsAndHours(db);
  const from = zonedToUtc(addDays(date, -1), "00:00", settings.timezone).toISOString();
  const to = zonedToUtc(addDays(date, 2), "00:00", settings.timezone).toISOString();
  const [a, b] = await Promise.all([
    db.from("appointments").select("id,start_at,end_at").in("status", OCCUPYING_STATUSES)
      .lt("start_at", to).gt("end_at", from),
    db.from("blocked_slots").select("start_at,end_at").lt("start_at", to).gt("end_at", from),
  ]);
  if (a.error || b.error) throw new Error("db_error");
  const iv = (r: { start_at: string; end_at: string }): Interval => ({ start: new Date(r.start_at), end: new Date(r.end_at) });
  return {
    settings, hours,
    occupied: (a.data ?? []).filter((r: { id: string }) => r.id !== excludeId).map(iv),
    blocked: (b.data ?? []).map(iv),
  };
}

export async function getAvailableSlots(db: SupabaseClient, date: string, now = new Date()): Promise<Slot[]> {
  const ctx = await loadContext(db, date);
  return computeSlots({ date, ...ctx, now });
}

export type CreateResult =
  | { ok: true; reference: string; token: string }
  | { ok: false; error: "invalid_slot" | "slot_taken" | "slot_unavailable" | "db_error" };

export async function createBooking(db: SupabaseClient, input: BookingInput, now = new Date()): Promise<CreateResult> {
  let ctx: ScheduleContext;
  try { ctx = await loadContext(db, input.date); } catch { return { ok: false, error: "db_error" }; }
  const slot = computeSlots({ date: input.date, ...ctx, now }).find((s) => s.startTime === input.time);
  if (!slot) return { ok: false, error: "invalid_slot" };

  const { token, hash } = generateManagementToken();
  const expires = new Date(new Date(slot.endAt).getTime() + 14 * 86400_000).toISOString();

  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = generateBookingReference();
    const { data, error } = await db.rpc("create_booking", {
      p_reference: reference, p_name: input.name, p_email: input.email, p_phone: input.phone,
      p_service: input.service, p_method: input.method, p_description: input.description || null,
      p_date: input.date, p_start_time: slot.startTime, p_end_time: slot.endTime,
      p_start_at: slot.startAt, p_end_at: slot.endAt, p_timezone: ctx.settings.timezone,
      p_token_hash: hash, p_token_expires: expires,
    });
    if (error || !data) return { ok: false, error: "db_error" };
    const res = data as { ok: boolean; error?: string };
    if (res.ok) return { ok: true, reference, token }; // confirmation only after a successful save
    if (res.error === "reference_conflict") continue;
    if (res.error === "slot_taken" || res.error === "slot_unavailable") return { ok: false, error: res.error };
    return { ok: false, error: "db_error" };
  }
  return { ok: false, error: "db_error" };
}

// ------------------------------------------------------------ customer side
type ApptRow = {
  id: string; booking_reference: string; customer_name: string; customer_email: string; service: string;
  appointment_date: string; start_time: string; end_time: string; start_at: string; end_at: string;
  timezone: string; meeting_method: string; status: Status; change_request: string | null;
  secure_management_token_hash: string; token_expires_at: string;
};

export type PublicBooking = {
  reference: string; name: string; service: string; date: string; startTime: string; endTime: string;
  timezone: string; method: string; status: Status; changeRequest: string | null;
};
export function toPublic(r: ApptRow): PublicBooking {
  return {
    reference: r.booking_reference, name: r.customer_name, service: r.service,
    date: r.appointment_date, startTime: r.start_time.slice(0, 5), endTime: r.end_time.slice(0, 5),
    timezone: r.timezone, method: r.meeting_method, status: r.status, changeRequest: r.change_request,
  };
}

/** Returns the row only if the caller proves ownership (valid token or matching email). */
export async function findOwnedBooking(
  db: SupabaseClient, ref: string, creds: { token?: string; email?: string }, now = new Date(),
): Promise<ApptRow | null> {
  const { data, error } = await db.from("appointments").select("*").eq("booking_reference", ref).maybeSingle();
  if (error) throw new Error("db_error");
  if (!data) return null;
  const row = data as ApptRow;
  if (creds.token) {
    if (new Date(row.token_expires_at) > now && safeEqual(hashToken(creds.token), row.secure_management_token_hash)) return row;
  }
  if (creds.email && safeEqual(creds.email.toLowerCase(), row.customer_email.toLowerCase())) return row;
  return null;
}

const CHANGEABLE: Status[] = ["pending", "approved", "reschedule_requested"];

export type ChangeResult = { ok: true } | { ok: false; error: "not_found" | "not_changeable" | "invalid_slot" | "db_error" };

export async function requestCancel(
  db: SupabaseClient, ref: string, creds: { token?: string; email?: string }, note: string, now = new Date(),
): Promise<ChangeResult> {
  try {
    const row = await findOwnedBooking(db, ref, creds, now);
    if (!row) return { ok: false, error: "not_found" };
    if (!CHANGEABLE.includes(row.status) || new Date(row.end_at) <= now) return { ok: false, error: "not_changeable" };
    const { error } = await db.from("appointments")
      .update({ change_request: "cancel", change_request_note: note || null, requested_start_at: null })
      .eq("id", row.id).in("status", CHANGEABLE);
    if (error) return { ok: false, error: "db_error" };
    await db.from("appointment_events").insert({ appointment_id: row.id, actor: "customer", action: "cancel_requested" });
    return { ok: true };
  } catch { return { ok: false, error: "db_error" }; }
}

export async function requestReschedule(
  db: SupabaseClient, ref: string, creds: { token?: string; email?: string },
  date: string, time: string, note: string, now = new Date(),
): Promise<ChangeResult> {
  try {
    const row = await findOwnedBooking(db, ref, creds, now);
    if (!row) return { ok: false, error: "not_found" };
    if (!CHANGEABLE.includes(row.status) || new Date(row.end_at) <= now) return { ok: false, error: "not_changeable" };
    const ctx = await loadContext(db, date, row.id);
    const slot = computeSlots({ date, ...ctx, now }).find((s) => s.startTime === time);
    if (!slot) return { ok: false, error: "invalid_slot" };
    // The current slot stays reserved; the requested one is only a preference until an admin acts.
    const { error } = await db.from("appointments").update({
      status: "reschedule_requested", change_request: "reschedule",
      change_request_note: note || null, requested_start_at: slot.startAt,
    }).eq("id", row.id).in("status", CHANGEABLE);
    if (error) return { ok: false, error: "db_error" };
    await db.from("appointment_events").insert({
      appointment_id: row.id, actor: "customer", action: "reschedule_requested", details: { requested_start_at: slot.startAt },
    });
    return { ok: true };
  } catch { return { ok: false, error: "db_error" }; }
}

// ---------------------------------------------------------------- admin side
export const TRANSITIONS: Record<string, { from: Status[]; to: Status }> = {
  approve: { from: ["pending", "reschedule_requested"], to: "approved" },
  reject: { from: ["pending"], to: "rejected" },
  cancel: { from: ["pending", "approved", "reschedule_requested"], to: "cancelled" },
  complete: { from: ["approved"], to: "completed" },
};

export type AdminResult = { ok: true } | { ok: false; error: "not_found" | "invalid_status" | "invalid_slot" | "slot_taken" | "slot_unavailable" | "db_error" };

export async function adminTransition(db: SupabaseClient, id: string, action: keyof typeof TRANSITIONS, adminId: string): Promise<AdminResult> {
  const rule = TRANSITIONS[action];
  const { data: cur, error: e1 } = await db.from("appointments").select("status").eq("id", id).maybeSingle();
  if (e1) return { ok: false, error: "db_error" };
  if (!cur) return { ok: false, error: "not_found" };
  if (!rule.from.includes(cur.status as Status)) return { ok: false, error: "invalid_status" };
  const patch: Record<string, unknown> = { status: rule.to };
  if (action === "approve") { patch.change_request = null; patch.change_request_note = null; patch.requested_start_at = null; }
  // Conditional on the status we read, so concurrent admin actions cannot overwrite each other.
  const { data, error } = await db.from("appointments").update(patch).eq("id", id).eq("status", cur.status).select("id");
  if (error) return { ok: false, error: "db_error" };
  if (!data || data.length === 0) return { ok: false, error: "invalid_status" };
  await db.from("appointment_events").insert({
    appointment_id: id, actor: `admin:${adminId}`, action, details: { from: cur.status, to: rule.to },
  });
  return { ok: true };
}

export async function adminReschedule(db: SupabaseClient, id: string, date: string, time: string, adminId: string, now = new Date()): Promise<AdminResult> {
  try {
    const ctx = await loadContext(db, date, id);
    // Admins are not bound by the minimum-notice rule, but the slot must still exist and be free.
    const slot = computeSlots({ date, ...ctx, settings: { ...ctx.settings, minNoticeHours: 0 }, now })
      .find((s) => s.startTime === time);
    if (!slot) return { ok: false, error: "invalid_slot" };
    const { data, error } = await db.rpc("reschedule_appointment", {
      p_id: id, p_date: date, p_start_time: slot.startTime, p_end_time: slot.endTime,
      p_start_at: slot.startAt, p_end_at: slot.endAt, p_actor: `admin:${adminId}`,
    });
    if (error || !data) return { ok: false, error: "db_error" };
    const res = data as { ok: boolean; error?: string };
    if (res.ok) return { ok: true };
    if (res.error === "not_found" || res.error === "invalid_status" || res.error === "slot_taken" || res.error === "slot_unavailable") {
      return { ok: false, error: res.error };
    }
    return { ok: false, error: "db_error" };
  } catch { return { ok: false, error: "db_error" }; }
}

/** Remove characters that have meaning inside PostgREST filter strings. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()%*\\"'`;:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}
