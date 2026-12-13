import { describe, expect, it } from "vitest";
import { adminTransition, createBooking, findOwnedBooking, requestCancel, sanitizeSearch, toPublic } from "@/lib/booking-service";
import { hashToken } from "@/lib/reference";
import { futureOpenDate, makeDb } from "./helpers/fake-db";

const input = (over = {}) => ({
  name: "Asha Rao", email: "asha@example.com", phone: "+919876543210", service: "web_design" as const,
  method: "whatsapp" as const, date: futureOpenDate(), time: "10:00", description: "", ...over,
});

describe("createBooking", () => {
  it("saves a valid booking and returns a reference + one-time token only after the DB succeeds", async () => {
    const { db, calls } = makeDb();
    const r = await createBooking(db, input());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.reference).toMatch(/^DC-[A-HJ-NP-Z2-9]{10}$/);
    const args = calls.rpc[0].args;
    expect(calls.rpc[0].name).toBe("create_booking");
    expect(args.p_reference).toBe(r.reference);
    expect(args.p_token_hash).toBe(hashToken(r.token));   // hash stored...
    expect(JSON.stringify(args)).not.toContain(r.token);   // ...plaintext never sent to the DB
    expect(args.p_timezone).toBe("Asia/Kolkata");
  });
  it("rejects a time that is not an offered slot (outside hours / off-grid)", async () => {
    for (const time of ["09:00", "10:15", "18:00", "23:30"]) {
      const { db, calls } = makeDb();
      expect(await createBooking(db, input({ time }))).toEqual({ ok: false, error: "invalid_slot" });
      expect(calls.rpc).toHaveLength(0);
    }
  });
  it("rejects closed days and past dates without touching the DB", async () => {
    const sunday = (() => { const d = new Date(); while (d.getUTCDay() !== 0 || d.getTime() < Date.now() + 86400000 * 2) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
    for (const date of [sunday, "2020-01-06"]) {
      const { db, calls } = makeDb();
      expect(await createBooking(db, input({ date }))).toEqual({ ok: false, error: "invalid_slot" });
      expect(calls.rpc).toHaveLength(0);
    }
  });
  it("does not offer a slot that is already booked (pending/approved/reschedule_requested)", async () => {
    const date = futureOpenDate();
    const start = new Date(`${date}T04:30:00Z`); // 10:00 IST
    const appt = { id: "a1", status: "pending", start_at: start.toISOString(), end_at: new Date(start.getTime() + 1800_000).toISOString() };
    const { db, calls } = makeDb({ appointments: [appt] });
    expect(await createBooking(db, input({ date }))).toEqual({ ok: false, error: "invalid_slot" });
    expect(calls.rpc).toHaveLength(0);
  });
  it("maps the DB exclusion-constraint race (slot_taken) to a failure, not a confirmation", async () => {
    const { db } = makeDb({ rpc: () => ({ data: { ok: false, error: "slot_taken" }, error: null }) });
    expect(await createBooking(db, input())).toEqual({ ok: false, error: "slot_taken" });
  });
  it("two simultaneous attempts: only the one the DB accepts succeeds", async () => {
    let taken = false;
    const { db } = makeDb({ rpc: () => {
      if (taken) return { data: { ok: false, error: "slot_taken" }, error: null };
      taken = true; return { data: { ok: true }, error: null };
    } });
    const [a, b] = await Promise.all([createBooking(db, input()), createBooking(db, input({ email: "b@example.com" }))]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
  });
  it("reports a database error instead of claiming success (rpc error)", async () => {
    const { db } = makeDb({ rpc: () => ({ data: null, error: { message: "boom" } }) });
    expect(await createBooking(db, input())).toEqual({ ok: false, error: "db_error" });
  });
  it("reports a database error when schedule data cannot be loaded", async () => {
    const { db, calls } = makeDb({ failTables: ["business_hours"] });
    expect(await createBooking(db, input())).toEqual({ ok: false, error: "db_error" });
    expect(calls.rpc).toHaveLength(0);
  });
  it("retries on a reference collision and gives up after 3 tries", async () => {
    let n = 0;
    const { db } = makeDb({ rpc: () => (++n < 3 ? { data: { ok: false, error: "reference_conflict" }, error: null } : { data: { ok: true }, error: null }) });
    expect((await createBooking(db, input())).ok).toBe(true);
    expect(n).toBe(3);
    const always = makeDb({ rpc: () => ({ data: { ok: false, error: "reference_conflict" }, error: null }) });
    expect(await createBooking(always.db, input())).toEqual({ ok: false, error: "db_error" });
  });
  it("honours blocked slots", async () => {
    const date = futureOpenDate();
    const blocked = [{ start_at: `${date}T04:00:00.000Z`, end_at: `${date}T06:00:00.000Z` }]; // 09:30-11:30 IST
    const { db } = makeDb({ blocked });
    expect(await createBooking(db, input({ date, time: "10:00" }))).toEqual({ ok: false, error: "invalid_slot" });
  });
});

const row = (over = {}) => ({
  id: "id1", booking_reference: "DC-ABCDEFGHJK", customer_name: "Asha", customer_email: "asha@example.com", service: "seo",
  appointment_date: "2099-01-05", start_time: "10:00:00", end_time: "10:30:00",
  start_at: "2099-01-05T04:30:00Z", end_at: "2099-01-05T05:00:00Z", timezone: "Asia/Kolkata",
  meeting_method: "phone", status: "pending", change_request: null,
  secure_management_token_hash: hashToken("tok-123"), token_expires_at: "2099-02-01T00:00:00Z", ...over,
});

describe("customer data isolation", () => {
  it("returns a booking only for a valid token or the matching email", async () => {
    const { db } = makeDb({ appointments: [row()] });
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { token: "tok-123" })).not.toBeNull();
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { email: "ASHA@example.com" })).not.toBeNull();
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { token: "wrong" })).toBeNull();
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { email: "other@example.com" })).toBeNull();
    expect(await findOwnedBooking(db, "DC-ZZZZZZZZZZ", { token: "tok-123" })).toBeNull();
  });
  it("rejects an expired token but still allows email verification", async () => {
    const { db } = makeDb({ appointments: [row({ token_expires_at: "2020-01-01T00:00:00Z" })] });
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { token: "tok-123" })).toBeNull();
    expect(await findOwnedBooking(db, "DC-ABCDEFGHJK", { token: "tok-123", email: "asha@example.com" })).not.toBeNull();
  });
  it("public view exposes no email, phone, token hash or internal id", () => {
    const pub = toPublic(row() as never) as Record<string, unknown>;
    const s = JSON.stringify(pub);
    for (const secret of ["asha@example.com", "secure_management", "token", "id1", "phone"]) expect(s).not.toContain(secret);
  });
});

describe("customer change requests", () => {
  it("records a cancellation request without cancelling the booking", async () => {
    const { db, calls } = makeDb({ appointments: [row()] });
    expect(await requestCancel(db, "DC-ABCDEFGHJK", { token: "tok-123" }, "plans changed", new Date("2099-01-01"))).toEqual({ ok: true });
    expect(calls.updates[0].patch).toMatchObject({ change_request: "cancel" });
    expect(calls.updates[0].patch).not.toHaveProperty("status");
  });
  it("refuses requests with bad credentials or on finished bookings", async () => {
    const a = makeDb({ appointments: [row()] });
    expect(await requestCancel(a.db, "DC-ABCDEFGHJK", { token: "nope" }, "")).toEqual({ ok: false, error: "not_found" });
    const b = makeDb({ appointments: [row({ status: "completed" })] });
    expect(await requestCancel(b.db, "DC-ABCDEFGHJK", { token: "tok-123" }, "", new Date("2099-01-01"))).toEqual({ ok: false, error: "not_changeable" });
  });
});

describe("admin status transitions", () => {
  it("approves and rejects pending bookings", async () => {
    const a = makeDb({ appointments: [row()] });
    expect(await adminTransition(a.db, "id1", "approve", "admin1")).toEqual({ ok: true });
    expect(a.calls.updates[0].patch).toMatchObject({ status: "approved" });
    const r = makeDb({ appointments: [row()] });
    expect(await adminTransition(r.db, "id1", "reject", "admin1")).toEqual({ ok: true });
    expect(r.calls.updates[0].patch).toMatchObject({ status: "rejected" });
  });
  it("cancellation releases the slot (status leaves the occupying set)", async () => {
    const { db, tables } = makeDb({ appointments: [row({ status: "approved" })] });
    expect(await adminTransition(db, "id1", "cancel", "admin1")).toEqual({ ok: true });
    expect(tables.appointments[0].status).toBe("cancelled");
    // The slot is offered again because only pending/approved/reschedule_requested are loaded as occupied.
    const date = "2099-01-05";
    const after = makeDb({ appointments: tables.appointments, settings: { ...{ id: 1, timezone: "Asia/Kolkata", slot_minutes: 30, buffer_minutes: 0, min_notice_hours: 0, max_advance_days: 36500 } } });
    const r = await createBooking(after.db, { ...input({ date, time: "10:00" }) });
    expect(r.ok).toBe(true);
  });
  it("blocks illegal transitions (e.g. completing a pending booking, reapproving a rejected one)", async () => {
    const a = makeDb({ appointments: [row()] });
    expect(await adminTransition(a.db, "id1", "complete", "admin1")).toEqual({ ok: false, error: "invalid_status" });
    const b = makeDb({ appointments: [row({ status: "rejected" })] });
    expect(await adminTransition(b.db, "id1", "approve", "admin1")).toEqual({ ok: false, error: "invalid_status" });
    expect(await adminTransition(b.db, "missing", "approve", "admin1")).toEqual({ ok: false, error: "not_found" });
  });
});

describe("search sanitising", () => {
  it("strips characters that could alter a PostgREST filter", () => {
    expect(sanitizeSearch("a,b)(c%*\"'")).not.toMatch(/[,()%*"']/);
    expect(sanitizeSearch("x".repeat(200)).length).toBeLessThanOrEqual(60);
  });
});
