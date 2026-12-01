import { loadPdfParse } from "@/lib/parsers/pdf-runtime";
import { type ParsedRow, isPersonalLooking } from "@/lib/parsers/types";
import { isKaspiBusinessRow, parseKaspiBusinessRows } from "@/lib/parsers/kaspi-business";

// Kaspi renders "Перевод на свой счёт" / "Поступление со своего счёта" —
// transfers between the user's own Kaspi accounts. Not income, not expense.
const INTERNAL_OPERATIONS = new Set([
  "Перевод на свой счет",
  "Перевод на свой счёт",
  "Поступление со своего счета",
  "Поступление со своего счёта",
]);

const DATE_RE = /^\d{2}\.\d{2}\.(\d{2}|\d{4})$/;
// Sign + digits grouped by (non-breaking) spaces + optional ",kopecks" + ₸.
// Kaspi may render the minus as "-", "−" (U+2212) or "–".
const AMOUNT_RE = /^[+\-−–]\s*\d[\d\s]*(?:[.,]\d{1,2})?\s*₸/;

function normalizeCell(cell: string | null | undefined): string {
  return (cell ?? "").replace(/[   ]/g, " ").trim();
}

function isTransactionRow(row: string[]): boolean {
  return row.length >= 4 && DATE_RE.test(normalizeCell(row[0])) && AMOUNT_RE.test(normalizeCell(row[1]));
}

/** A row with extra columns (e.g. a split "details" column) → exactly 4 cells. */
function toFourColumns(row: string[]): string[] {
  const cells = row.map(normalizeCell);
  if (cells.length === 4) return cells;
  return [cells[0], cells[1], cells[2], cells.slice(3).filter(Boolean).join("\n")];
}

function parseKaspiDate(raw: string): string {
  const [dd, mm, yy] = raw.split(".");
  return `${yy.length === 2 ? `20${yy}` : yy}-${mm}-${dd}`;
}

/** "- 10 532,80 ₸ (- 23,20 USD)" -> { tiyn: 1053280, isIncome: false } */
function parseKaspiAmount(raw: string): { tiyn: number; isIncome: boolean } {
  const leading = normalizeCell(raw.split("(")[0]);
  const isIncome = leading.startsWith("+");
  const numeric = leading.replace(/[+\-−–₸\s]/g, "").replace(",", ".");
  const tenge = Number.parseFloat(numeric);
  return { tiyn: Math.round(tenge * 100), isIncome };
}

// Known Kaspi operation names, longest first, so multi-word ones win when
// splitting a plain-text line into "operation" and "details".
const KNOWN_OPERATIONS = [
  ...INTERNAL_OPERATIONS,
  "Покупка",
  "Пополнение",
  "Перевод",
  "Снятие",
  "Разное",
  "Платеж",
  "Платёж",
  "Оплата",
].sort((a, b) => b.length - a.length);

const TEXT_LINE_RE =
  /^(\d{2}\.\d{2}\.(?:\d{2}|\d{4}))\s+([+\-−–]\s*\d[\d\s]*(?:[.,]\d{1,2})?\s*₸(?:\s*\([^)]*\))?)\s+(.+)$/;

/**
 * Fallback for statements whose table has no ruled cell borders (pdf-parse's
 * table detector only sees stroked lines): parse the plain text line by line.
 * "22.11.26 - 1 850,00 ₸ Покупка SMALL" → [date, amount, operation, details].
 * A line that doesn't start with a date continues the previous row's details.
 */
export function kaspiTextToRows(text: string): string[][] {
  const rows: string[][] = [];
  let last: string[] | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = normalizeCell(rawLine).replace(/\s+/g, " ");
    if (!line) continue;
    const match = TEXT_LINE_RE.exec(line);
    if (match) {
      const [, date, amount, rest] = match;
      const operation = KNOWN_OPERATIONS.find((op) => rest === op || rest.startsWith(`${op} `));
      const op = operation ?? rest.split(" ")[0];
      last = [date, amount, op, rest.slice(op.length).trim()];
      rows.push(last);
    } else if (last && !/^--\s*\d+\s+of\s+\d+\s*--$/.test(line) && !DATE_RE.test(line.split(" ")[0])) {
      // Wrapped details — but stop at page footers / section headers.
      if (/^(Дата|Итого|Всего|Остаток|Сумма)/i.test(line)) {
        last = null;
        continue;
      }
      last[3] = last[3] ? `${last[3]}\n${line}` : line;
    }
  }
  return rows;
}

/**
 * Pure row parser — takes the flat list of 4-column transaction rows exactly
 * as `PDFParse#getTable()` returns them (table headers already filtered out
 * by the caller via `isTransactionRow`). Kept separate from PDF I/O so it's
 * directly unit-testable against a fixture.
 */
export function parseKaspiRows(rows: string[][]): ParsedRow[] {
  return rows.filter(isTransactionRow).map((row) => {
    const [dateRaw, amountRaw, operationRaw, detailsRaw] = toFourColumns(row);
    const operation = operationRaw.trim();
    const { tiyn, isIncome } = parseKaspiAmount(amountRaw);
    const description = detailsRaw.replace(/\s*\n\s*/g, ", ").trim();
    const isInternal = INTERNAL_OPERATIONS.has(operation);
    const type = isInternal ? "internal" : isIncome ? "income" : "expense";

    return {
      date: parseKaspiDate(dateRaw),
      amountTiyn: tiyn,
      type,
      rawOperation: operation,
      description,
      isPersonalLooking: isPersonalLooking(description, operation, type),
    };
  });
}

export async function parseKaspiPdf(buffer: Buffer): Promise<ParsedRow[]> {
  const PDFParse = await loadPdfParse();
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getTable();
    const rows: string[][] = [];
    const businessRows: string[][] = [];
    let tableCount = 0;
    const rowShapes = new Map<number, number>();
    for (const page of result.pages) {
      for (const table of page.tables ?? []) {
        tableCount++;
        for (const row of table) rowShapes.set(row.length, (rowShapes.get(row.length) ?? 0) + 1);
        rows.push(...table.filter(isTransactionRow));
        businessRows.push(...table.filter(isKaspiBusinessRow));
      }
    }
    // Kaspi Business (ИП account) statement: 9 columns with Дебет/Кредит.
    if (businessRows.length > 0) return parseKaspiBusinessRows(businessRows);
    if (rows.length > 0) return parseKaspiRows(rows);

    // No ruled table found (or none with transaction rows) → plain text.
    const { text } = await parser.getText();
    const textRows = kaspiTextToRows(text);
    if (textRows.length === 0) {
      // Shape-only diagnostics (no statement contents) for the Vercel logs.
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      console.warn("[kaspi-pdf] no transactions found", {
        pages: result.pages.length,
        tables: tableCount,
        rowLengths: Object.fromEntries(rowShapes),
        textLines: lines.length,
        linesStartingWithDate: lines.filter((l) => /^\s*\d{2}\.\d{2}\.\d{2,4}\b/.test(l)).length,
        linesWithTenge: lines.filter((l) => l.includes("₸")).length,
      });
    }
    return parseKaspiRows(textRows);
  } finally {
    await parser.destroy();
  }
}
