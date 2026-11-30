import { isoLocal } from "@/lib/tax/calculate";

export type PeriodType = "month" | "quarter" | "halfYear";

export type PeriodKey = {
  type: PeriodType;
  year: number;
  // 0-11 for month, 0-3 for quarter, 0-1 for halfYear
  index: number;
};

const SPAN_MONTHS: Record<PeriodType, number> = {
  month: 1,
  quarter: 3,
  halfYear: 6,
};

function periodCount(type: PeriodType): number {
  return 12 / SPAN_MONTHS[type];
}

export function getCurrentPeriod(type: PeriodType, today: Date = new Date()): PeriodKey {
  const span = SPAN_MONTHS[type];
  return { type, year: today.getFullYear(), index: Math.floor(today.getMonth() / span) };
}

/** Inclusive [start, end] ISO date bounds ("YYYY-MM-DD") of the period. */
export function getPeriodRange(key: PeriodKey): { startIso: string; endIso: string } {
  const span = SPAN_MONTHS[key.type];
  const startMonth = key.index * span;
  const start = new Date(key.year, startMonth, 1);
  const end = new Date(key.year, startMonth + span, 0);
  return { startIso: isoLocal(start), endIso: isoLocal(end) };
}

export function getPreviousPeriod(key: PeriodKey): PeriodKey {
  if (key.index > 0) return { ...key, index: key.index - 1 };
  return { type: key.type, year: key.year - 1, index: periodCount(key.type) - 1 };
}

export function getNextPeriod(key: PeriodKey): PeriodKey {
  const count = periodCount(key.type);
  if (key.index < count - 1) return { ...key, index: key.index + 1 };
  return { type: key.type, year: key.year + 1, index: 0 };
}

/** True once `key` reaches or passes the real current period — used to cap "next" navigation. */
export function isCurrentOrFuture(key: PeriodKey, today: Date = new Date()): boolean {
  const current = getCurrentPeriod(key.type, today);
  return key.year > current.year || (key.year === current.year && key.index >= current.index);
}
