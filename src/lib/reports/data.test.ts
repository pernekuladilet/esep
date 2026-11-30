import { describe, expect, it } from "vitest";
import { buildReportData } from "@/lib/reports/data";
import type { SummaryRow } from "@/lib/assistant/summary";

const today = new Date(2026, 10, 22); // Nov 22, 2026

function row(date: string, type: "income" | "expense", amountTiyn: number, categorySlug: string | null = null): SummaryRow {
  return { date, type, amountTiyn, categorySlug };
}

describe("buildReportData", () => {
  it("computes income/expense/profit for the period and the percent change vs the previous one", () => {
    const rows: SummaryRow[] = [
      row("2026-11-05", "income", 200_000_00),
      row("2026-11-10", "expense", 50_000_00, "cogs"),
      row("2026-10-05", "income", 100_000_00),
      row("2026-10-10", "expense", 50_000_00, "cogs"),
    ];
    const period = { type: "month" as const, year: 2026, index: 10 }; // November
    const result = buildReportData(rows, period, null, today);

    expect(result.income).toEqual({ current: 200_000_00, previous: 100_000_00, changePercent: 100 });
    expect(result.expense).toEqual({ current: 50_000_00, previous: 50_000_00, changePercent: 0 });
    expect(result.profit.current).toBe(150_000_00);
    expect(result.profit.previous).toBe(50_000_00);
  });

  it("returns null changePercent when the previous period had zero and the current period is nonzero", () => {
    const rows: SummaryRow[] = [row("2026-11-05", "income", 100_000_00)];
    const period = { type: "month" as const, year: 2026, index: 10 };
    const result = buildReportData(rows, period, null, today);
    expect(result.income.changePercent).toBeNull();
  });

  it("breaks expenses down by category, sorted descending, with a percentage share", () => {
    const rows: SummaryRow[] = [
      row("2026-11-05", "expense", 70_00_00, "cogs"),
      row("2026-11-06", "expense", 30_00_00, "rent"),
    ];
    const period = { type: "month" as const, year: 2026, index: 10 };
    const result = buildReportData(rows, period, null, today);
    expect(result.categories).toEqual([
      { slug: "cogs", amountTiyn: 70_00_00, share: 70 },
      { slug: "rent", amountTiyn: 30_00_00, share: 30 },
    ]);
  });

  it("omits the tax block entirely when the business isn't on the simplified regime", () => {
    const period = { type: "month" as const, year: 2026, index: 10 };
    const result = buildReportData([], period, null, today);
    expect(result.tax).toBeNull();
  });

  it("computes tax due from the half-year the period's start date falls in", () => {
    const rows: SummaryRow[] = [row("2026-11-05", "income", 1_000_000_00)];
    const period = { type: "month" as const, year: 2026, index: 10 }; // Nov -> H2 2026
    const result = buildReportData(rows, period, 4, today);
    expect(result.tax).not.toBeNull();
    expect(result.tax!.taxDueTiyn).toBe(40_000_00); // 4% of 1,000,000
  });

  it("covers a full quarter's date range, not just one month of it", () => {
    const rows: SummaryRow[] = [
      row("2026-10-01", "income", 100_00_00),
      row("2026-11-01", "income", 100_00_00),
      row("2026-12-01", "income", 100_00_00),
    ];
    const period = { type: "quarter" as const, year: 2026, index: 3 }; // Q4: Oct-Dec
    const result = buildReportData(rows, period, null, today);
    expect(result.income.current).toBe(300_00_00);
  });
});
