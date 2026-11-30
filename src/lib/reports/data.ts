import { calculateTax, getDeadlines, getHalfYear, getPeriodRange as getTaxPeriodRange, daysUntil } from "@/lib/tax/calculate";
import { getPeriodRange, getPreviousPeriod, type PeriodKey } from "@/lib/reports/period";
import type { SummaryRow } from "@/lib/assistant/summary";

export type CategoryBreakdownItem = { slug: string; amountTiyn: number; share: number };

export type ReportTaxInfo = {
  ratePercent: number;
  taxDueTiyn: number;
  reportDeadline: { date: Date; daysLeft: number };
  payDeadline: { date: Date; daysLeft: number };
};

export type ReportData = {
  period: PeriodKey;
  startIso: string;
  endIso: string;
  income: { current: number; previous: number; changePercent: number | null };
  expense: { current: number; previous: number; changePercent: number | null };
  profit: { current: number; previous: number; changePercent: number | null };
  categories: CategoryBreakdownItem[];
  tax: ReportTaxInfo | null;
};

function sumByType(rows: SummaryRow[], type: "income" | "expense"): number {
  return rows.filter((r) => r.type === type).reduce((acc, r) => acc + r.amountTiyn, 0);
}

function changePercent(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

function rowsInRange(rows: SummaryRow[], startIso: string, endIso: string): SummaryRow[] {
  return rows.filter((r) => r.date >= startIso && r.date <= endIso);
}

/**
 * Pure — everything needed to render both the on-page preview and the PDF.
 * `rows` should already span both the period and its predecessor (the
 * caller decides how far back to fetch, same split as
 * src/lib/assistant/summary.ts).
 */
export function buildReportData(
  rows: SummaryRow[],
  period: PeriodKey,
  taxRatePercent: number | null,
  today: Date = new Date(),
): ReportData {
  const { startIso, endIso } = getPeriodRange(period);
  const previousPeriod = getPreviousPeriod(period);
  const previousRange = getPeriodRange(previousPeriod);

  const currentRows = rowsInRange(rows, startIso, endIso);
  const previousRows = rowsInRange(rows, previousRange.startIso, previousRange.endIso);

  const income = sumByType(currentRows, "income");
  const previousIncome = sumByType(previousRows, "income");
  const expense = sumByType(currentRows, "expense");
  const previousExpense = sumByType(previousRows, "expense");
  const profit = income - expense;
  const previousProfit = previousIncome - previousExpense;

  const categoryTotals = new Map<string, number>();
  for (const row of currentRows) {
    if (row.type !== "expense") continue;
    const slug = row.categorySlug ?? "other";
    categoryTotals.set(slug, (categoryTotals.get(slug) ?? 0) + row.amountTiyn);
  }
  const categories: CategoryBreakdownItem[] = [...categoryTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, amountTiyn]) => ({
      slug,
      amountTiyn,
      share: expense > 0 ? Math.round((amountTiyn / expense) * 100) : 0,
    }));

  let tax: ReportTaxInfo | null = null;
  if (taxRatePercent !== null) {
    // The tax period (half-year) doesn't line up with every report period
    // (a quarter can straddle two half-years) — anchor it to the period's
    // own start date, which is simple and matches "which half-year is this
    // report mostly in" well enough for a reference figure.
    const [y, m, d] = startIso.split("-").map(Number);
    const half = getHalfYear(new Date(y, m - 1, d));
    const halfRange = getTaxPeriodRange(half.year, half.half);
    const halfIncome = sumByType(rowsInRange(rows, halfRange.startIso, halfRange.endIso), "income");
    const { reportDate, payDate } = getDeadlines(half.year, half.half);
    tax = {
      ratePercent: taxRatePercent,
      taxDueTiyn: calculateTax(halfIncome, taxRatePercent),
      reportDeadline: { date: reportDate, daysLeft: daysUntil(reportDate, today) },
      payDeadline: { date: payDate, daysLeft: daysUntil(payDate, today) },
    };
  }

  return {
    period,
    startIso,
    endIso,
    income: { current: income, previous: previousIncome, changePercent: changePercent(income, previousIncome) },
    expense: { current: expense, previous: previousExpense, changePercent: changePercent(expense, previousExpense) },
    profit: { current: profit, previous: previousProfit, changePercent: changePercent(profit, previousProfit) },
    categories,
    tax,
  };
}
