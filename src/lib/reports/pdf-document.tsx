import { Document, Page, View, Text, Svg, Path, Rect, Font, StyleSheet } from "@react-pdf/renderer";
import path from "node:path";
import { formatTenge } from "@/lib/format";
import { CATEGORY_COLORS } from "@/lib/category-colors";
import type { ReportData } from "@/lib/reports/data";

// Local files, not a runtime fetch — this renders inside a Vercel Serverless
// Function on every download request, and the default Helvetica has no
// Cyrillic or Kazakh (Cyrillic Extended) glyphs at all. A network dependency
// here (e.g. fetching from Google Fonts per request, as the OG image does)
// would make every report generation depend on fonts.gstatic.com being
// reachable from Vercel at that exact moment; a committed file has none of
// that risk. Registered once per cold start — repeat calls are a no-op.
const FONTS_DIR = path.join(process.cwd(), "src/lib/reports/fonts");
let fontsRegistered = false;
function ensureFontsRegistered() {
  if (fontsRegistered) return;
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: path.join(FONTS_DIR, "NotoSans-Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONTS_DIR, "NotoSans-Bold.ttf"), fontWeight: 700 },
    ],
  });
  fontsRegistered = true;
}

const styles = StyleSheet.create({
  page: { fontFamily: "NotoSans", fontSize: 10, padding: 36, color: "#0f172a" },
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  brand: { fontSize: 14, fontWeight: 700, color: "#0f766e" },
  businessName: { fontSize: 16, fontWeight: 700, marginTop: 12 },
  periodLabel: { fontSize: 11, color: "#475569", marginBottom: 16 },
  summaryRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 6, padding: 10 },
  summaryLabel: { fontSize: 9, color: "#64748b", marginBottom: 4 },
  summaryValue: { fontSize: 14, fontWeight: 700 },
  summaryChange: { fontSize: 8, color: "#64748b", marginTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: 700, marginBottom: 8, marginTop: 8 },
  contentRow: { flexDirection: "row", gap: 16 },
  table: { flex: 1 },
  tableHeaderRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 4,
    marginBottom: 4,
  },
  tableRow: { flexDirection: "row", paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0" },
  tableHeaderCell: { fontSize: 8, color: "#64748b", fontWeight: 700 },
  tableCellCategory: { flex: 2 },
  tableCellAmount: { flex: 1, textAlign: "right" },
  tableCellShare: { flex: 1, textAlign: "right" },
  swatch: { width: 7, height: 7, borderRadius: 2, marginRight: 4 },
  categoryNameRow: { flexDirection: "row", alignItems: "center" },
  chartBox: { width: 150, alignItems: "center", justifyContent: "center" },
  taxBox: { marginTop: 20, borderWidth: 1, borderColor: "#fcd34d", backgroundColor: "#fffbeb", borderRadius: 6, padding: 10 },
  taxLine: { fontSize: 9, marginTop: 2 },
  disclaimer: { marginTop: 24, fontSize: 8, color: "#94a3b8", textAlign: "center" },
  noExpenses: { fontSize: 9, color: "#94a3b8" },
});

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

/** SVG path for one pie slice, from startAngle to endAngle (degrees, 0 = top, clockwise). */
function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  if (endAngle - startAngle >= 359.999) {
    // A full circle can't be drawn as a single arc (start === end) — draw two halves.
    const mid = startAngle + 180;
    return [...arcPath(cx, cy, r, startAngle, mid).split(" "), ...arcPath(cx, cy, r, mid, endAngle).split(" ")].join(
      " ",
    );
  }
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function PieChart({ categories, size = 130 }: { categories: ReportData["categories"]; size?: number }) {
  const r = size / 2;
  const total = categories.reduce((acc, c) => acc + c.amountTiyn, 0);
  if (total === 0) return null;

  // Computed up front (no mutation during the render-time map below) so
  // each slice's start angle is just the running sum of the ones before it.
  const slices = categories.reduce<{ slug: string; start: number; end: number }[]>((acc, category) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
    const end = start + (category.amountTiyn / total) * 360;
    acc.push({ slug: category.slug, start, end });
    return acc;
  }, []);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((slice) => (
        <Path
          key={slice.slug}
          d={arcPath(r, r, r, slice.start, slice.end)}
          fill={CATEGORY_COLORS[slice.slug] ?? "#64748b"}
        />
      ))}
    </Svg>
  );
}

function Logo() {
  return (
    <Svg width={22} height={22} viewBox="0 0 32 32">
      <Rect x={0} y={0} width={32} height={32} rx={9} fill="#0f766e" />
      <Path d="M8 17.5L13 22.5L24 10" stroke="#ffffff" strokeWidth={3} fill="none" />
    </Svg>
  );
}

function SummaryCard({
  label,
  value,
  changeLabel,
}: {
  label: string;
  value: string;
  changeLabel: string | null;
}) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
      {changeLabel && <Text style={styles.summaryChange}>{changeLabel}</Text>}
    </View>
  );
}

export type ReportPdfLabels = {
  income: string;
  expense: string;
  profit: string;
  changeLabel: (change: ReportData["income"]["change"]) => string;
  categoryColumnHeaders: { category: string; amount: string; share: string };
  categoryNames: Record<string, string>;
  noExpenses: string;
  taxTitle: string;
  taxRateLabel: string;
  taxForPeriodLabel: string;
  taxAccruedLabel: string;
  reportDeadlineLabel: string;
  payDeadlineLabel: string;
  disclaimer: string;
};

export function ReportPdf({
  businessName,
  periodLabel,
  data,
  labels,
}: {
  businessName: string;
  periodLabel: string;
  data: ReportData;
  labels: ReportPdfLabels;
}) {
  ensureFontsRegistered();

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Logo />
          <Text style={styles.brand}>Esep</Text>
        </View>
        <Text style={styles.businessName}>{businessName}</Text>
        <Text style={styles.periodLabel}>{periodLabel}</Text>

        <View style={styles.summaryRow}>
          <SummaryCard
            label={labels.income}
            value={formatTenge(data.income.current)}
            changeLabel={labels.changeLabel(data.income.change)}
          />
          <SummaryCard
            label={labels.expense}
            value={formatTenge(data.expense.current)}
            changeLabel={labels.changeLabel(data.expense.change)}
          />
          <SummaryCard
            label={labels.profit}
            value={formatTenge(data.profit.current)}
            changeLabel={labels.changeLabel(data.profit.change)}
          />
        </View>

        <View style={styles.contentRow}>
          <View style={styles.table}>
            {data.categories.length === 0 ? (
              <Text style={styles.noExpenses}>{labels.noExpenses}</Text>
            ) : (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, styles.tableCellCategory]}>
                    {labels.categoryColumnHeaders.category}
                  </Text>
                  <Text style={[styles.tableHeaderCell, styles.tableCellAmount]}>
                    {labels.categoryColumnHeaders.amount}
                  </Text>
                  <Text style={[styles.tableHeaderCell, styles.tableCellShare]}>
                    {labels.categoryColumnHeaders.share}
                  </Text>
                </View>
                {data.categories.map((category) => (
                  <View key={category.slug} style={styles.tableRow}>
                    <View style={[styles.tableCellCategory, styles.categoryNameRow]}>
                      <View style={[styles.swatch, { backgroundColor: CATEGORY_COLORS[category.slug] ?? "#64748b" }]} />
                      <Text>{labels.categoryNames[category.slug] ?? category.slug}</Text>
                    </View>
                    <Text style={styles.tableCellAmount}>{formatTenge(category.amountTiyn)}</Text>
                    <Text style={styles.tableCellShare}>{category.share}%</Text>
                  </View>
                ))}
              </>
            )}
          </View>
          {data.categories.length > 0 && (
            <View style={styles.chartBox}>
              <PieChart categories={data.categories} />
            </View>
          )}
        </View>

        {data.tax && (
          <View style={styles.taxBox}>
            <Text style={{ fontSize: 10, fontWeight: 700 }}>{labels.taxTitle}</Text>
            <Text style={styles.taxLine}>
              {labels.taxRateLabel}: {data.tax.ratePercent}%
            </Text>
            <Text style={styles.taxLine}>
              {labels.taxForPeriodLabel}: {formatTenge(data.tax.periodTaxDueTiyn)}
            </Text>
            <Text style={styles.taxLine}>
              {labels.taxAccruedLabel}: {formatTenge(data.tax.accruedTaxDueTiyn)}
            </Text>
            <Text style={styles.taxLine}>{labels.reportDeadlineLabel}</Text>
            <Text style={styles.taxLine}>{labels.payDeadlineLabel}</Text>
          </View>
        )}

        <Text style={styles.disclaimer}>{labels.disclaimer}</Text>
      </Page>
    </Document>
  );
}
