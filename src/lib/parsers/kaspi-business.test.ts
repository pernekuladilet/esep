import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isKaspiBusinessRow, parseBusinessAmount, parseKaspiBusinessRows } from "./kaspi-business";

const fixture: string[][] = JSON.parse(
  readFileSync(join(__dirname, "../../../tests/fixtures/kaspi-business-rows.json"), "utf8"),
);

describe("Kaspi Business statement", () => {
  const rows = parseKaspiBusinessRows(fixture);

  it("keeps only transaction rows (no headers, column numbers or totals)", () => {
    expect(fixture.filter(isKaspiBusinessRow)).toHaveLength(6);
    expect(rows).toHaveLength(6);
  });

  it("parses amounts to integer tiyn", () => {
    expect(parseBusinessAmount("1 675 780,15")).toBe(167578015);
    expect(parseBusinessAmount("1 665 696,8")).toBe(166569680);
    expect(parseBusinessAmount("4 822")).toBe(482200);
  });

  it("maps Дебет to expense and Кредит to income, with the date from the first line", () => {
    expect(rows[1]).toMatchObject({ date: "2026-11-29", amountTiyn: 482200, type: "expense" });
    expect(rows[2]).toMatchObject({ amountTiyn: 45125, type: "expense" });
    expect(rows[3]).toMatchObject({ amountTiyn: 4750000, type: "income", isPersonalLooking: false });
  });

  it("treats own-funds transfers (КНП 342) as internal in both directions", () => {
    expect(rows[0]).toMatchObject({ type: "internal", amountTiyn: 4222675, rawOperation: "КНП 342" });
    expect(rows[4]).toMatchObject({ type: "internal", amountTiyn: 10000000 });
  });

  it("builds a one-line description: purpose — counterparty (without БИН)", () => {
    expect(rows[2].description).toBe(
      "Оплата за услуги процессинга Без НДС за 29/11/2026 — ТОО Kaspi Pay",
    );
    expect(rows[5].description).toBe("Фрукти . Оплата с Kaspi QR — ТОО Фрукти");
  });
});
