import { describe, expect, it } from "vitest";
import { addDays, isValidDateString, todayInTz, weekdayOf, zonedToUtc } from "@/lib/time";

describe("time helpers", () => {
  it("converts Asia/Kolkata wall time to UTC (+05:30)", () => {
    expect(zonedToUtc("2026-10-19", "10:00", "Asia/Kolkata").toISOString()).toBe("2026-10-19T04:30:00.000Z");
  });
  it("handles DST in zones that have it", () => {
    expect(zonedToUtc("2026-07-01", "09:00", "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
    expect(zonedToUtc("2026-01-15", "09:00", "America/New_York").toISOString()).toBe("2026-01-15T14:00:00.000Z");
  });
  it("computes today in the business timezone, not the server's", () => {
    // 20:00 UTC on the 18th is already the 19th in Kolkata.
    expect(todayInTz("Asia/Kolkata", new Date("2026-10-18T20:00:00Z"))).toBe("2026-10-19");
    expect(todayInTz("UTC", new Date("2026-10-18T20:00:00Z"))).toBe("2026-10-18");
  });
  it("validates calendar dates", () => {
    expect(isValidDateString("2026-02-29")).toBe(false);
    expect(isValidDateString("2028-02-29")).toBe(true);
    expect(isValidDateString("2026-13-01")).toBe(false);
    expect(isValidDateString("26-1-1")).toBe(false);
  });
  it("does date arithmetic and weekdays", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-10-19")).toBe(1); // Monday
  });
});
