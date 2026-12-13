/**
 * Integration tests against a REAL, SEPARATE Supabase test project (never production).
 * Skipped automatically unless TEST_SUPABASE_URL, TEST_SUPABASE_SERVICE_ROLE_KEY and
 * TEST_SUPABASE_ANON_KEY are set. Requires supabase/migrations/001_booking.sql applied.
 */
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_SUPABASE_URL, svc = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY, anonKey = process.env.TEST_SUPABASE_ANON_KEY;
const enabled = Boolean(url && svc && anonKey);

describe.skipIf(!enabled)("database constraints, RPCs and RLS", () => {
  const admin = createClient(url!, svc!, { auth: { persistSession: false } });
  const anon = createClient(url!, anonKey!, { auth: { persistSession: false } });
  const day = "2099-01-05";
  const slot = (h: number) => ({ s: new Date(`${day}T${String(h).padStart(2, "0")}:00:00Z`), e: new Date(`${day}T${String(h).padStart(2, "0")}:30:00Z`) });
  let n = 0;
  const book = (h: number, email = "t@example.com") => {
    const { s, e } = slot(h);
    return admin.rpc("create_booking", {
      p_reference: `DC-TEST${String(++n).padStart(6, "0")}`, p_name: "Test User", p_email: email, p_phone: "+919999999999",
      p_service: "seo", p_method: "phone", p_description: null, p_date: day, p_start_time: "10:00", p_end_time: "10:30",
      p_start_at: s.toISOString(), p_end_at: e.toISOString(), p_timezone: "UTC", p_token_hash: "h".repeat(64),
      p_token_expires: "2100-01-01T00:00:00Z",
    });
  };
  const cleanup = () => admin.from("appointments").delete().like("booking_reference", "DC-TEST%");
  beforeAll(cleanup); afterAll(cleanup);

  it("books a free slot", async () => { expect((await book(1)).data).toMatchObject({ ok: true }); });
  it("rejects a second booking of the same slot", async () => { expect((await book(1, "o@example.com")).data).toMatchObject({ ok: false, error: "slot_taken" }); });
  it("of two concurrent attempts for one slot, exactly one succeeds", async () => {
    const results = await Promise.all([book(2), book(2, "b@example.com"), book(2, "c@example.com")]);
    expect(results.filter((r) => r.data?.ok).length).toBe(1);
  });
  it("releases the slot when the booking is cancelled", async () => {
    const { data } = await book(3);
    await admin.from("appointments").update({ status: "cancelled" }).eq("id", data.id);
    expect((await book(3, "again@example.com")).data).toMatchObject({ ok: true });
  });
  it("rejects rescheduling onto an occupied slot", async () => {
    const { data } = await book(4);
    await book(5);
    const { s, e } = slot(5);
    const r = await admin.rpc("reschedule_appointment", { p_id: data.id, p_date: day, p_start_time: "10:00", p_end_time: "10:30", p_start_at: s.toISOString(), p_end_at: e.toISOString(), p_actor: "test" });
    expect(r.data).toMatchObject({ ok: false, error: "slot_taken" });
  });
  it("refuses bookings over a blocked slot", async () => {
    const { s, e } = slot(8);
    const b = await admin.from("blocked_slots").insert({ start_at: s.toISOString(), end_at: e.toISOString(), reason: "test" }).select("id").single();
    expect((await book(8)).data).toMatchObject({ ok: false, error: "slot_unavailable" });
    await admin.from("blocked_slots").delete().eq("id", b.data!.id);
  });
  it("RLS: anonymous users cannot read or write private tables", async () => {
    for (const t of ["appointments", "admin_users", "appointment_events", "blocked_slots", "business_hours", "booking_settings"]) {
      const r = await anon.from(t).select("*").limit(1);
      expect(r.error !== null || (r.data ?? []).length === 0, t).toBe(true);
    }
    expect((await anon.from("appointments").insert({ customer_name: "x" })).error).not.toBeNull();
  });
  it("RLS: anonymous users cannot call the booking RPCs directly", async () => {
    const { s, e } = slot(9);
    const r = await anon.rpc("create_booking", { p_reference: "DC-TESTANON01", p_name: "x", p_email: "x@x.co", p_phone: "1234567", p_service: "seo", p_method: "phone", p_description: null, p_date: day, p_start_time: "10:00", p_end_time: "10:30", p_start_at: s.toISOString(), p_end_at: e.toISOString(), p_timezone: "UTC", p_token_hash: "h", p_token_expires: "2100-01-01T00:00:00Z" });
    expect(r.error).not.toBeNull();
  });
});
