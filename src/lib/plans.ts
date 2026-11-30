export const PLANS = ["free", "pro", "business"] as const;
export type Plan = (typeof PLANS)[number];

/** `null` means unlimited. */
export const AI_CHAT_DAILY_LIMITS: Record<Plan, number | null> = {
  free: 5,
  pro: 50,
  business: null,
};

/** `null` means unlimited. */
export const TRANSACTION_MONTHLY_LIMITS: Record<Plan, number | null> = {
  free: 50,
  pro: null,
  business: null,
};

export function getDailyLimit(plan: Plan): number | null {
  return AI_CHAT_DAILY_LIMITS[plan];
}

export function getMonthlyTransactionLimit(plan: Plan): number | null {
  return TRANSACTION_MONTHLY_LIMITS[plan];
}

/** `limit === null` means unlimited — never over. */
export function isOverLimit(used: number, limit: number | null): boolean {
  if (limit === null) return false;
  return used >= limit;
}

export type Feature = "import" | "reports";

const FEATURE_PLANS: Record<Feature, Plan[]> = {
  import: ["pro", "business"],
  reports: ["pro", "business"],
};

export function hasFeature(plan: Plan, feature: Feature): boolean {
  return FEATURE_PLANS[feature].includes(plan);
}
