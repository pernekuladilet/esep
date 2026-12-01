import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kaspiTextToRows, parseKaspiRows } from "./kaspi-pdf";

const fixtureRows: string[][] = JSON.parse(
  readFileSync(join(__dirname, "../../../tests/fixtures/kaspi-statement-rows.json"), "utf8"),
);

describe("parseKaspiRows", () => {
  const rows = parseKaspiRows(fixtureRows);

  it("parses every row in the fixture", () => {
    expect(rows).toHaveLength(fixtureRows.length);
  });

  it("converts dates to YYYY-MM-DD with a 2000s century", () => {
    expect(rows[0].date).toBe("2026-11-22");
  });

  it("converts the amount to whole tiyn and infers income/expense from the sign", () => {
    const purchase = rows.find((r) => r.description === "SMALL");
    expect(purchase?.amountTiyn).toBe(185000);
    expect(purchase?.type).toBe("expense");

    const topUp = rows.find((r) => r.rawOperation === "Пополнение" && r.amountTiyn === 1050000);
    expect(topUp?.type).toBe("income");
  });

  it("strips a parenthetical FX equivalent out of the amount", () => {
    const row = rows.find((r) => r.description === "ANTHROPIC* CLAUDE SUB" && r.type === "expense");
    expect(row?.amountTiyn).toBe(1050000);
  });

  it("flattens a multi-line details cell into one description", () => {
    const row = rows.find((r) => r.description.includes("Курсовая разница"));
    expect(row?.description).toBe("ANTHROPIC* CLAUDE SUB, Курсовая разница");
  });

  it("marks transfers between the user's own accounts as internal, not income/expense", () => {
    const internalRows = rows.filter((r) => r.type === "internal");
    expect(internalRows).toHaveLength(2);
    expect(internalRows.map((r) => r.rawOperation).sort()).toEqual(
      ["Перевод на свой счет", "Поступление со своего счета"].sort(),
    );
  });

  it("flags personal-looking transfers and merchants, but not business ones", () => {
    const toIndividual = rows.find((r) => r.description === "Жанна К.");
    expect(toIndividual?.isPersonalLooking).toBe(true);

    const fromIndividual = rows.find((r) => r.description === "Асхат М.");
    expect(fromIndividual?.isPersonalLooking).toBe(true);

    const wolt = rows.find((r) => r.description === "Wolt");
    expect(wolt?.isPersonalLooking).toBe(true);

    const grocery = rows.find((r) => r.description === "Magnum Cash&Carry");
    expect(grocery?.isPersonalLooking).toBe(false);

    // Income is only "not personal" when it clearly looks like business
    // revenue — a plain top-up from another bank card doesn't qualify.
    const otherBank = rows.find((r) => r.description === "С карты другого банка");
    expect(otherBank?.isPersonalLooking).toBe(true);
  });

  it("hides income by default unless it looks like real business revenue", () => {
    const personalTopUp = rows.find((r) => r.description === "Асхат М.");
    expect(personalTopUp?.isPersonalLooking).toBe(true);

    const businessTopUp = rows.find((r) => r.description === "ИП Nurlanov, Kaspi QR");
    expect(businessTopUp?.isPersonalLooking).toBe(false);
  });

  it("keeps duplicate same-day, same-amount rows from the same statement as separate entries", () => {
    const waterRows = rows.filter((r) => r.description === "Живая Вода");
    expect(waterRows).toHaveLength(2);
  });
});

describe("Kaspi format variations", () => {
  it("accepts 4-digit years, U+2212 minus, non-breaking spaces and extra columns", () => {
    const rows = parseKaspiRows([
      ["22.11.2026", "− 1 850,00 ₸", "Покупка", "SMALL"],
      ["21.11.26", "+ 10 500,00 ₸", "Пополнение", "Асхат", "М."],
      ["Дата", "Сумма", "Операция", "Детали"],
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ date: "2026-11-22", amountTiyn: 185000, type: "expense" });
    expect(rows[1]).toMatchObject({ amountTiyn: 1050000, type: "income", description: "Асхат, М." });
  });
});

describe("kaspiTextToRows", () => {
  it("splits plain-text lines and joins wrapped details", () => {
    const text = [
      "Выписка по Kaspi Gold",
      "Дата Сумма Операция Детали",
      "22.11.26 - 1 850,00 ₸ Покупка SMALL",
      "12.11.26 + 85,00 ₸ (+ 0,17 USD) Покупка ANTHROPIC* CLAUDE SUB",
      "Курсовая разница",
      "19.11.26 - 5 000,00 ₸ Перевод на свой счет Kaspi Депозит",
      "-- 1 of 1 --",
    ].join("\n");
    expect(kaspiTextToRows(text)).toEqual([
      ["22.11.26", "- 1 850,00 ₸", "Покупка", "SMALL"],
      ["12.11.26", "+ 85,00 ₸ (+ 0,17 USD)", "Покупка", "ANTHROPIC* CLAUDE SUB\nКурсовая разница"],
      ["19.11.26", "- 5 000,00 ₸", "Перевод на свой счет", "Kaspi Депозит"],
    ]);
    const parsed = parseKaspiRows(kaspiTextToRows(text));
    expect(parsed[1]).toMatchObject({ amountTiyn: 8500, type: "income" });
    expect(parsed[2].type).toBe("internal");
  });
});
