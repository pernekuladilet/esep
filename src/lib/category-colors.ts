// Brand-teal-led, but each category gets a genuinely distinct hue rather
// than shades of the same teal — four near-identical teals used to blend
// together on a pie chart with thin slices (dashboard and PDF reports
// share this palette, so fixing it here fixes both at once).
// Lives outside any "use client" module so server components (e.g. the
// dashboard page, the PDF report generator) can read it too, not just
// client-rendered charts.
export const CATEGORY_COLORS: Record<string, string> = {
  revenue: "#0f9b8e",
  cogs: "#2563eb",
  rent: "#7c3aed",
  salary: "#16a34a",
  utilities: "#db2777",
  taxes: "#f59e0b",
  advertising: "#0891b2",
  other: "#64748b",
};
