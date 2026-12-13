import { describe, expect, it } from "vitest";
import { computeSlots, type Hours, type Settings } from "@/lib/slots";
import { zonedToUtc } from "@/lib/time";

const settings: Settings = { timezone: "Asia/Kolkata", slotMinutes: 30, bufferMinutes: 0, minNoticeHours: 0, maxAdvanceDays: 60 };
const hours: Hours[] = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ weekday: d, isOpen: d !== 0, opening: "10:00", closing: "12:00" }));
const now = new Date("2026-10-19T00:00:00Z"); // Monday 05:30 IST
const MON = "2026-10-26", SUN = "2026-10-25";
const run = (over: Partial<Parameters<typeof computeSlots>[0]> = {}) =>
  computeSlots({ date: MON, settings, hours, occupied: [], blocked: [], now, ...over });
const iv = (date: string, a: string, b: string) => ({ start: zonedToUtc(date, a, settings.timezone), end: zonedToUtc(date, b, settings.timezone) });

describe("computeSlots", () => {
  it("offers every configured slot on an open day", () => {
    expect(run().map((s) => s.startTime)).toEqual(["10:00", "10:30", "11:00", "11:30"]);
  });
  it("returns UTC instants matching the business timezone", () => {
    expect(run()[0].startAt).toBe("2026-10-26T04:30:00.000Z");
  });
  it("offers nothing on closed days", () => { expect(run({ date: SUN })).toEqual([]); });
  it("offers nothing for past dates", () => { expect(run({ date: "2026-10-18" })).toEqual([]); });
  it("offers nothing for invalid dates", () => { expect(run({ date: "2026-02-31" })).toEqual([]); });
  it("respects the maximum advance-booking window", () => {
    expect(run({ settings: { ...settings, maxAdvanceDays: 3 } })).toEqual([]);
  });
  it("respects minimum notice", () => {
    const at = new Date("2026-10-26T04:45:00Z"); // 10:15 IST on the day
    const s = run({ now: at, settings: { ...settings, minNoticeHours: 1 } }).map((x) => x.startTime);
    expect(s).toEqual(["11:30"]);
  });
  it("hides slots occupied by pending/approved bookings", () => {
    expect(run({ occupied: [iv(MON, "10:30", "11:00")] }).map((s) => s.startTime)).toEqual(["10:00", "11:00", "11:30"]);
  });
  it("hides blocked slots", () => {
    expect(run({ blocked: [iv(MON, "10:00", "11:00")] }).map((s) => s.startTime)).toEqual(["11:00", "11:30"]);
  });
  it("hides everything when the whole day is blocked", () => {
    expect(run({ blocked: [iv(MON, "00:00", "23:59")] })).toEqual([]);
  });
  it("applies buffer time between appointments", () => {
    const s = run({ settings: { ...settings, bufferMinutes: 30 }, occupied: [iv(MON, "10:00", "10:30")] }).map((x) => x.startTime);
    expect(s).toEqual(["11:00"]); // 10:30 would sit inside the buffer
  });
  it("never produces a slot that overruns closing time", () => {
    const s = run({ settings: { ...settings, slotMinutes: 45 } }).map((x) => x.endTime);
    expect(s.every((e) => e <= "12:00")).toBe(true);
  });
});
