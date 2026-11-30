import { getTranslations } from "next-intl/server";
import ExcelJS from "exceljs";
import { getPeriodRange } from "@/lib/reports/period";
import { isoLocal } from "@/lib/tax/calculate";
import { hasFeature } from "@/lib/plans";
import { parsePeriodParams, requireBusinessForApi } from "@/lib/reports/shared";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type OperationRow = {
  date: string;
  type: "income" | "expense";
  amount: number;
  description: string | null;
  counterparty: string | null;
  source: string;
  categories: { slug: string } | null;
};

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
  const { startIso, endIso } = getPeriodRange(period);

  // This is the business owner exporting their own data for their own
  // records — unlike the AI assistant's summary (lib/assistant/summary.ts),
  // which deliberately never sees description/counterparty, there's no
  // privacy boundary being crossed here, so the full row is fine to include.
  const { data } = await supabase
    .from("transactions")
    .select("date, type, amount, description, counterparty, source, categories(slug)")
    .eq("business_id", business.id)
    .gte("date", startIso)
    .lte("date", endIso)
    .order("date", { ascending: true });

  const rows = (data ?? []) as unknown as OperationRow[];

  const t = await getTranslations({ locale, namespace: "operations" });
  const tReports = await getTranslations({ locale, namespace: "reports" });
  const tCategories = await getTranslations({ locale, namespace: "categories" });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(tReports("title"));

  sheet.columns = [
    { header: t("table.date"), key: "date", width: 12 },
    { header: t("table.type"), key: "type", width: 12 },
    { header: t("table.category"), key: "category", width: 18 },
    { header: t("table.description"), key: "description", width: 30 },
    { header: t("table.source"), key: "source", width: 12 },
    { header: t("table.amount"), key: "amount", width: 14 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const row of rows) {
    sheet.addRow({
      date: row.date,
      type: row.type === "income" ? t("typeOptions.income") : t("typeOptions.expense"),
      category: row.categories?.slug
        ? tCategories(row.categories.slug as Parameters<typeof tCategories>[0])
        : "—",
      description: [row.description, row.counterparty].filter(Boolean).join(" — ") || "—",
      source: t(`sourceOptions.${row.source}` as Parameters<typeof t>[0]),
      amount: Math.round(row.amount / 100),
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `${tReports("filenamePrefix")}-${isoLocal(new Date())}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
