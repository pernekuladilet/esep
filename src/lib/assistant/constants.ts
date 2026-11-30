export const SUMMARY_PERIOD_OPTIONS = ["thisMonth", "lastMonth", "last3", "last6", "thisYear"] as const;
export type SummaryPeriod = (typeof SUMMARY_PERIOD_OPTIONS)[number];
