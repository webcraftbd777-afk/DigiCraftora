import { describe, expect, it } from "vitest";
import { generateBookingReference, generateManagementToken, hashToken, safeEqual } from "@/lib/reference";

describe("booking reference and tokens", () => {
  it("generates references in the expected non-guessable format", () => {
    for (let i = 0; i < 200; i++) expect(generateBookingReference()).toMatch(/^DC-[A-HJ-NP-Z2-9]{10}$/);
  });
  it("does not collide across many generations", () => {
    const set = new Set(Array.from({ length: 5000 }, generateBookingReference));
    expect(set.size).toBe(5000);
  });
  it("never stores the plaintext token: only its hash", () => {
    const { token, hash } = generateManagementToken();
    expect(hash).not.toBe(token);
    expect(hash).toBe(hashToken(token));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(token.length).toBeGreaterThanOrEqual(40);
  });
  it("compares securely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
