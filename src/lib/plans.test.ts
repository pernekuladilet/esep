import { describe, expect, it } from "vitest";
import { getDailyLimit, getMonthlyTransactionLimit, hasFeature, isOverLimit } from "@/lib/plans";

describe("getDailyLimit", () => {
  it("returns the configured limit for free and pro", () => {
    expect(getDailyLimit("free")).toBe(5);
    expect(getDailyLimit("pro")).toBe(50);
  });

  it("returns null (unlimited) for business", () => {
    expect(getDailyLimit("business")).toBeNull();
  });
});

describe("getMonthlyTransactionLimit", () => {
  it("returns 50 for free and null (unlimited) for pro/business", () => {
    expect(getMonthlyTransactionLimit("free")).toBe(50);
    expect(getMonthlyTransactionLimit("pro")).toBeNull();
    expect(getMonthlyTransactionLimit("business")).toBeNull();
  });
});

describe("isOverLimit", () => {
  it("is false below the limit and true at or above it", () => {
    expect(isOverLimit(4, 5)).toBe(false);
    expect(isOverLimit(5, 5)).toBe(true);
    expect(isOverLimit(6, 5)).toBe(true);
  });

  it("is never over limit when the limit is null", () => {
    expect(isOverLimit(0, null)).toBe(false);
    expect(isOverLimit(1_000_000, null)).toBe(false);
  });
});

describe("hasFeature", () => {
  it("gates import and reports behind pro/business, not free", () => {
    expect(hasFeature("free", "import")).toBe(false);
    expect(hasFeature("pro", "import")).toBe(true);
    expect(hasFeature("business", "import")).toBe(true);
    expect(hasFeature("free", "reports")).toBe(false);
    expect(hasFeature("pro", "reports")).toBe(true);
    expect(hasFeature("business", "reports")).toBe(true);
  });
});
