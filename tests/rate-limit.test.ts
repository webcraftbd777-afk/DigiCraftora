import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(resetRateLimits);
  it("allows up to the limit then blocks", () => {
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, 0)).toBe(true);
    expect(rateLimit("k", 3, 1000, 1)).toBe(false);
  });
  it("is per key and resets after the window", () => {
    rateLimit("a", 1, 1000, 0);
    expect(rateLimit("a", 1, 1000, 1)).toBe(false);
    expect(rateLimit("b", 1, 1000, 1)).toBe(true);
    expect(rateLimit("a", 1, 1000, 1001)).toBe(true);
  });
});
