import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireBusiness } from "@/lib/business/current";
import { fetchSummaryRows } from "@/lib/assistant/summary";
import { buildReportData } from "@/lib/reports/data";
import {
  getCurrentPeriod,
  getPreviousPeriod,
  getNextPeriod,
  isCurrentOrFuture,
  type PeriodKey,
  type PeriodType,
} from "@/lib/reports/period";
import { getPeriodLabel, monthsAgoIso, parsePeriodParams } from "@/lib/reports/shared";
import type { PeriodChange } from "@/lib/reports/data";
import { CATEGORY_COLORS } from "@/lib/category-colors";
import { formatTenge } from "@/lib/format";
import { hasFeature } from "@/lib/plans";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LockedFeature } from "@/components/plans/locked-feature";
import { cn } from "cn";

const PERIOD_TYPES: PeriodType[] = ["month", "quarter", "halfYear"];

type Props = {
  searchParams: Promise<{ type?: string; year?: string; index?: string }>;
};

function periodQuery(period: PeriodKey) {
  return { type: period.type, year: String(period.year), index: String(period.index) };
}

export default async function ReportsPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = await getLocale();
  const t = await getTranslations("reports");
  const tCategories = await getTranslations("categories");
  const { supabase, business, plan } = await requireBusiness();

  if (!hasFeature(plan, "reports")) {
    const tPlans = await getTranslations("plans");
    return (
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center px-4 py-10 sm:px-6">
        <LockedFeature description={tPlans("locked.reportsDescription")} />
      </main>
    );
  }

  const urlParams = new URLSearchParams();
  if (params.type) urlParams.set("type", params.type);
  if (params.year) urlParams.set("year", params.year);
  if (params.index) urlParams.set("index", params.index);
  const period = parsePeriodParams(urlParams);

  const rows = await fetchSummaryRows(supabase, business.id, monthsAgoIso(13));
  const taxRate = business.tax_regime === "simplified" ? Number(business.tax_rate) : null;
  const data = buildReportData(rows, period, taxRate);
  const periodLabel = await getPeriodLabel(period, locale);

  const previousPeriod = getPreviousPeriod(period);
  const nextPeriod = getNextPeriod(period);
  const isAtCurrent = isCurrentOrFuture(period);

  function changeLabel(change: PeriodChange) {
    if (change.type === "percent") {
      const sign = change.value > 0 ? "+" : "";
      return t("vsPrevious", { percent: `${sign}${change.value}` });
    }
    const sign = change.value > 0 ? "+" : change.value < 0 ? "−" : "";
    return t("vsPreviousAbsolute", { amount: `${sign}${formatTenge(Math.abs(change.value))}` });
  }

  const halfYearLabel = data.tax
    ? await getPeriodLabel({ type: "halfYear", year: data.tax.halfYear.year, index: data.tax.halfYear.half - 1 }, locale)
    : "";

  const downloadParams = new URLSearchParams({ ...periodQuery(period), locale });

  return (
    <main className="mx-auto flex max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={`/api/reports/excel?${downloadParams.toString()}`}>{t("downloadExcel")}</a>
          </Button>
          <Button asChild size="sm">
            <a href={`/api/reports/pdf?${downloadParams.toString()}`}>{t("downloadPdf")}</a>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PERIOD_TYPES.map((type) => (
          <Link
            key={type}
            href={{ pathname: "/reports", query: periodQuery(type === period.type ? period : getCurrentPeriod(type)) }}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              type === period.type
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {t(`periodTypeOptions.${type}`)}
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3">
        <Button asChild variant="ghost" size="icon-sm">
          <Link href={{ pathname: "/reports", query: periodQuery(previousPeriod) }}>
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
        </Button>
        <span className="min-w-40 text-center text-sm font-medium capitalize">{periodLabel}</span>
        {isAtCurrent ? (
          <Button variant="ghost" size="icon-sm" disabled>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button asChild variant="ghost" size="icon-sm">
            <Link href={{ pathname: "/reports", query: periodQuery(nextPeriod) }}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t("income")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-brand">{formatTenge(data.income.current)}</p>
            <p className="text-xs text-muted-foreground">{changeLabel(data.income.change)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t("expense")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatTenge(data.expense.current)}</p>
            <p className="text-xs text-muted-foreground">{changeLabel(data.expense.change)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t("profit")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatTenge(data.profit.current)}</p>
            <p className="text-xs text-muted-foreground">{changeLabel(data.profit.change)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("categoryTable.category")}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noExpenses")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.categories.map((item) => (
                <li key={item.slug} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[item.slug] ?? "#64748b" }}
                        aria-hidden="true"
                      />
                      {tCategories(item.slug as Parameters<typeof tCategories>[0])}
                    </span>
                    <span className="font-medium">
                      {formatTenge(item.amountTiyn)} <span className="text-muted-foreground">({item.share}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${item.share}%`, backgroundColor: CATEGORY_COLORS[item.slug] ?? "#64748b" }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {data.tax && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("taxTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            <span>
              {t("taxRateLabel")}: {data.tax.ratePercent}%
            </span>
            <span>
              {t("taxForPeriodLabel")}: {formatTenge(data.tax.periodTaxDueTiyn)}
            </span>
            <span>
              {t("taxAccruedLabel", { period: halfYearLabel })}: {formatTenge(data.tax.accruedTaxDueTiyn)}
            </span>
          </CardContent>
        </Card>
      )}

      <p className="text-center text-xs text-muted-foreground">{t("disclaimer")}</p>
    </main>
  );
}
