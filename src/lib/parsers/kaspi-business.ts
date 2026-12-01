import { type ParsedRow, isPersonalLooking } from "@/lib/parsers/types";

// Kaspi Business (ИП current account) statement — a 9-column ruled table:
//   1 Номер документа | 2 Дата операции ("dd.mm.yyyy\nhh:mm:ss") | 3 Дебет |
//   4 Кредит | 5 Получатель/отправитель ("ТОО X БИН/ИИН\n123…") | 6 ИИК |
//   7 БИК | 8 КНП | 9 Назначение платежа
// Дебет = money out (expense), Кредит = money in (income).

const DATE_RE = /^(\d{2})\.(\d{2})\.(\d{4})/;
const AMOUNT_RE = /^\d[\d\s]*(?:,\d{1,2})?$/;

// КНП 342 — transfer of the owner's own funds between their Kaspi Gold card
// and the business account (both directions). Not revenue, not an expense.
const INTERNAL_KNP = new Set(["342"]);

function clean(cell: string | null | undefined): string {
  return (cell ?? "").replace(/[   ]/g, " ").replace(/\s+/g, " ").trim();
}

/** "1 675 780,15" → 167578015 (integer tiyn, no float math). */
export function parseBusinessAmount(raw: string): number {
  const compact = clean(raw).replace(/\s/g, "");
  const [tenge, kop = ""] = compact.split(",");
  return Number.parseInt(tenge, 10) * 100 + Number.parseInt(kop.padEnd(2, "0").slice(0, 2) || "0", 10);
}

function hasAmount(cell: string | undefined): boolean {
  return AMOUNT_RE.test(clean(cell));
}

export function isKaspiBusinessRow(row: string[]): boolean {
  return (
    row.length === 9 &&
    /^\d+$/.test(clean(row[0])) &&
    DATE_RE.test(clean(row[1])) &&
    (hasAmount(row[2]) || hasAmount(row[3]))
  );
}

/** "ТОО Kaspi Pay БИН/ИИН\n200840000951" → "ТОО Kaspi Pay" */
function counterpartyName(raw: string): string {
  return clean(raw.split(/БИН\s*\/\s*ИИН/i)[0]);
}

export function parseKaspiBusinessRows(rows: string[][]): ParsedRow[] {
  return rows.filter(isKaspiBusinessRow).map((row) => {
    const [, dateRaw, debitRaw, creditRaw, counterpartyRaw, , , knpRaw, purposeRaw] = row;
    const [, dd, mm, yyyy] = DATE_RE.exec(clean(dateRaw))!;
    const isIncome = !hasAmount(debitRaw) && hasAmount(creditRaw);
    const amountTiyn = parseBusinessAmount(isIncome ? creditRaw : debitRaw);
    const knp = clean(knpRaw);
    const purpose = clean(purposeRaw);
    const counterparty = counterpartyName(counterpartyRaw);
    const description = counterparty ? `${purpose} — ${counterparty}` : purpose;
    const type = INTERNAL_KNP.has(knp) ? "internal" : isIncome ? "income" : "expense";

    return {
      date: `${yyyy}-${mm}-${dd}`,
      amountTiyn,
      type,
      rawOperation: knp ? `КНП ${knp}` : "",
      description,
      // A business current account: income is business income by default;
      // only obviously personal merchants are flagged on the expense side.
      isPersonalLooking: type === "expense" ? isPersonalLooking(description, "", "expense") : false,
    };
  });
}
