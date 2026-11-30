import { getTranslations } from "next-intl/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { fetchSummaryRows } from "@/lib/assistant/summary";
import { buildReportData } from "@/lib/reports/data";
import { isoLocal } from "@/lib/tax/calculate";
import { formatTenge } from "@/lib/format";
import { hasFeature } from "@/lib/plans";
import { ReportPdf, type ReportPdfLabels } from "@/lib/reports/pdf-document";
import { getPeriodLabel, monthsAgoIso, parsePeriodParams, requireBusinessForApi } from "@/lib/reports/shared";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const auth = await requireBusinessForApi();
  if ("error" in auth) {
    return new Response("Unauthorized", { status: auth.error });
  }
  const { supabase, business, plan } = auth;

  if (!hasFeature(plan, "reports")) {
    return new Response("Plan required", { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") ?? "ru";
  const period = parsePeriodParams(searchParams);

  const t = await getTranslations({ locale, namespace: "reports" });
  const tCategories = await getTranslations({ locale, namespace: "categories" });
  const tTaxes = await getTranslations({ locale, namespace: "taxes" });

  const rows = await fetchSummaryRows(supabase, business.id, monthsAgoIso(13));
  const taxRate = business.tax_regime === "simplified" ? Number(business.tax_rate) : null;
  const data = buildReportData(rows, period, taxRate);

  const categoryNames: Record<string, string> = {};
  for (const slug of ["revenue", "cogs", "rent", "salary", "utilities", "taxes", "advertising", "other"]) {
    categoryNames[slug] = tCategories(slug as Parameters<typeof tCategories>[0]);
  }

  const halfYearLabel = data.tax
    ? await getPeriodLabel({ type: "halfYear", year: data.tax.halfYear.year, index: data.tax.halfYear.half - 1 }, locale)
    : "";

  const labels: ReportPdfLabels = {
    income: t("income"),
    expense: t("expense"),
    profit: t("profit"),
    changeLabel: (change) => {
      if (change.type === "percent") {
        const sign = change.value > 0 ? "+" : "";
        return t("vsPrevious", { percent: `${sign}${change.value}` });
      }
      const sign = change.value > 0 ? "+" : change.value < 0 ? "−" : "";
      return t("vsPreviousAbsolute", { amount: `${sign}${formatTenge(Math.abs(change.value))}` });
    },
    categoryColumnHeaders: {
      category: t("categoryTable.category"),
      amount: t("categoryTable.amount"),
      share: t("categoryTable.share"),
    },
    categoryNames,
    noExpenses: t("noExpenses"),
    taxTitle: t("taxTitle"),
    taxRateLabel: t("taxRateLabel"),
    taxForPeriodLabel: t("taxForPeriodLabel"),
    taxAccruedLabel: t("taxAccruedLabel", { period: halfYearLabel }),
    reportDeadlineLabel: data.tax
      ? `${tTaxes("reportDeadline")}: ${formatDate(data.tax.reportDeadline.date, locale)} (${daysLabel(data.tax.reportDeadline.daysLeft, tTaxes)})`
      : "",
    payDeadlineLabel: data.tax
      ? `${tTaxes("payDeadline")}: ${formatDate(data.tax.payDeadline.date, locale)} (${daysLabel(data.tax.payDeadline.daysLeft, tTaxes)})`
      : "",
    disclaimer: t("disclaimer"),
  };

  const periodLabel = await getPeriodLabel(period, locale);
  const buffer = await renderToBuffer(
    <ReportPdf businessName={business.name} periodLabel={periodLabel} data={data} labels={labels} />,
  );

  const filename = `${t("filenamePrefix")}-${isoLocal(new Date())}.pdf`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

function formatDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function daysLabel(days: number, t: Awaited<ReturnType<typeof getTranslations<"taxes">>>): string {
  if (days > 0) return t("daysLeft", { count: days });
  if (days === 0) return t("dueToday");
  return t("daysOverdue", { count: Math.abs(days) });
}
