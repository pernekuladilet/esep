import { describe, expect, it } from "vitest";
import {
  getCurrentPeriod,
  getPeriodRange,
  getPreviousPeriod,
  getNextPeriod,
  isCurrentOrFuture,
} from "@/lib/reports/period";

describe("getCurrentPeriod", () => {
  it("maps a date to the right month/quarter/half-year index", () => {
    const date = new Date(2026, 6, 15); // Jul 15, 2026
    expect(getCurrentPeriod("month", date)).toEqual({ type: "month", year: 2026, index: 6 });
    expect(getCurrentPeriod("quarter", date)).toEqual({ type: "quarter", year: 2026, index: 2 });
    expect(getCurrentPeriod("halfYear", date)).toEqual({ type: "halfYear", year: 2026, index: 1 });
  });
});

describe("getPeriodRange", () => {
  it("covers the right calendar range for a quarter", () => {
    // Q1 2026 = Jan-Mar
    expect(getPeriodRange({ type: "quarter", year: 2026, index: 0 })).toEqual({
      startIso: "2026-01-01",
      endIso: "2026-03-31",
    });
    // Q4 2026 = Oct-Dec
    expect(getPeriodRange({ type: "quarter", year: 2026, index: 3 })).toEqual({
      startIso: "2026-10-01",
      endIso: "2026-12-31",
    });
  });

  it("covers the right calendar range for a half-year", () => {
    expect(getPeriodRange({ type: "halfYear", year: 2026, index: 0 })).toEqual({
      startIso: "2026-01-01",
      endIso: "2026-06-30",
    });
    expect(getPeriodRange({ type: "halfYear", year: 2026, index: 1 })).toEqual({
      startIso: "2026-07-01",
      endIso: "2026-12-31",
    });
  });

  it("covers a single month exactly", () => {
    expect(getPeriodRange({ type: "month", year: 2026, index: 1 })).toEqual({
      startIso: "2026-02-01",
      endIso: "2026-02-28",
    });
  });
});

describe("getPreviousPeriod / getNextPeriod", () => {
  it("rolls a month over into the previous year", () => {
    expect(getPreviousPeriod({ type: "month", year: 2026, index: 0 })).toEqual({
      type: "month",
      year: 2025,
      index: 11,
    });
  });

  it("rolls a quarter over into the next year", () => {
    expect(getNextPeriod({ type: "quarter", year: 2026, index: 3 })).toEqual({
      type: "quarter",
      year: 2027,
      index: 0,
    });
  });

  it("rolls a half-year over in both directions", () => {
    expect(getNextPeriod({ type: "halfYear", year: 2026, index: 1 })).toEqual({
      type: "halfYear",
      year: 2027,
      index: 0,
    });
    expect(getPreviousPeriod({ type: "halfYear", year: 2026, index: 0 })).toEqual({
      type: "halfYear",
      year: 2025,
      index: 1,
    });
  });

  it("stays within the same year for a normal step", () => {
    expect(getNextPeriod({ type: "month", year: 2026, index: 4 })).toEqual({
      type: "month",
      year: 2026,
      index: 5,
    });
  });
});

describe("isCurrentOrFuture", () => {
  const today = new Date(2026, 6, 15); // Jul 2026 -> Q3, H2

  it("is false for a period strictly before today's", () => {
    expect(isCurrentOrFuture({ type: "month", year: 2026, index: 5 }, today)).toBe(false);
    expect(isCurrentOrFuture({ type: "quarter", year: 2026, index: 1 }, today)).toBe(false);
  });

  it("is true for today's own period and anything after", () => {
    expect(isCurrentOrFuture({ type: "month", year: 2026, index: 6 }, today)).toBe(true);
    expect(isCurrentOrFuture({ type: "month", year: 2026, index: 7 }, today)).toBe(true);
    expect(isCurrentOrFuture({ type: "month", year: 2027, index: 0 }, today)).toBe(true);
  });
});
