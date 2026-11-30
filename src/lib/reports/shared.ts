import { getTranslations } from "next-intl/server";
import { isoLocal } from "@/lib/tax/calculate";
import {
  getCurrentPeriod,
  getPeriodRange,
  isCurrentOrFuture,
  type PeriodKey,
  type PeriodType,
} from "@/lib/reports/period";

export { requireBusinessForApi } from "@/lib/business/current";

export function monthsAgoIso(months: number, from: Date = new Date()): string {
  return isoLocal(new Date(from.getFullYear(), from.getMonth() - months, 1));
}

const PERIOD_TYPES: PeriodType[] = ["month", "quarter", "halfYear"];

export function parsePeriodParams(searchParams: URLSearchParams): PeriodKey {
  const typeParam = searchParams.get("type");
  const type: PeriodType = PERIOD_TYPES.includes(typeParam as PeriodType) ? (typeParam as PeriodType) : "month";

  const yearParam = Number.parseInt(searchParams.get("year") ?? "", 10);
  const indexParam = Number.parseInt(searchParams.get("index") ?? "", 10);
  const current = getCurrentPeriod(type);

  const requested: PeriodKey = {
    type,
    year: Number.isFinite(yearParam) ? yearParam : current.year,
    index: Number.isFinite(indexParam) ? indexParam : current.index,
  };

  // Never allow requesting a period past the real current one — same cap
  // the /dashboard and /taxes month/period switchers already enforce.
  return isCurrentOrFuture(requested) ? current : requested;
}

export async function getPeriodLabel(period: PeriodKey, locale: string): Promise<string> {
  if (period.type === "month") {
    const { startIso } = getPeriodRange(period);
    const [y, m, d] = startIso.split("-").map(Number);
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(y, m - 1, d));
  }
  if (period.type === "quarter") {
    const t = await getTranslations({ locale, namespace: "reports" });
    return t("quarterLabel", { quarter: period.index + 1, year: period.year });
  }
  const t = await getTranslations({ locale, namespace: "taxes" });
  return period.index === 0 ? t("periodLabelH1", { year: period.year }) : t("periodLabelH2", { year: period.year });
}
