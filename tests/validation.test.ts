import { describe, expect, it } from "vitest";
import { adminActionSchema, bookingSchema, lookupSchema, refSchema } from "@/lib/validation";

const ok = { name: "Asha Rao", email: "Asha@Example.com", phone: "+91 98765-43210", service: "seo", method: "phone", date: "2026-11-02", time: "10:00" };

describe("bookingSchema", () => {
  it("accepts a valid booking and normalises email/phone", () => {
    const r = bookingSchema.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) { expect(r.data.email).toBe("asha@example.com"); expect(r.data.phone).toBe("+919876543210"); expect(r.data.description).toBe(""); }
  });
  for (const f of ["name", "email", "phone", "service", "method", "date", "time"]) {
    it(`rejects a missing ${f}`, () => {
      const { [f]: _omit, ...rest } = ok as Record<string, string>; void _omit;
      expect(bookingSchema.safeParse(rest).success).toBe(false);
    });
  }
  it("rejects invalid emails", () => {
    for (const email of ["", "nope", "a@b", "a b@c.com", "@x.com"]) expect(bookingSchema.safeParse({ ...ok, email }).success).toBe(false);
  });
  it("rejects invalid phone numbers", () => {
    for (const phone of ["", "12345", "abcdefghij", "+1234567890123456", "98765 4321x"]) expect(bookingSchema.safeParse({ ...ok, phone }).success).toBe(false);
  });
  it("rejects unknown services / methods and malformed dates / times", () => {
    expect(bookingSchema.safeParse({ ...ok, service: "hacking" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...ok, method: "pigeon" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...ok, date: "2026-02-30" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...ok, time: "25:00" }).success).toBe(false);
  });
  it("limits description length", () => {
    expect(bookingSchema.safeParse({ ...ok, description: "x".repeat(1000) }).success).toBe(true);
    expect(bookingSchema.safeParse({ ...ok, description: "x".repeat(1001) }).success).toBe(false);
  });
  it("rejects a filled honeypot and strips control characters", () => {
    expect(bookingSchema.safeParse({ ...ok, website: "http://spam" }).success).toBe(false);
    const r = bookingSchema.safeParse({ ...ok, name: "As\u0000ha" });
    expect(r.success && r.data.name).toBe("Asha");
  });
});

describe("other schemas", () => {
  it("validates reference format and requires credentials for lookup", () => {
    expect(refSchema.safeParse("DC-ABCDEFGHJK").success).toBe(true);
    expect(refSchema.safeParse("DC-0000000000").success).toBe(false);
    expect(lookupSchema.safeParse({ ref: "DC-ABCDEFGHJK" }).success).toBe(false);
    expect(lookupSchema.safeParse({ ref: "DC-ABCDEFGHJK", email: "a@b.co" }).success).toBe(true);
  });
  it("requires explicit confirmation for admin actions", () => {
    expect(adminActionSchema.safeParse({ action: "cancel" }).success).toBe(false);
    expect(adminActionSchema.safeParse({ action: "cancel", confirm: true }).success).toBe(true);
    expect(adminActionSchema.safeParse({ action: "reschedule", confirm: true, date: "2026-11-02" }).success).toBe(false);
  });
});
