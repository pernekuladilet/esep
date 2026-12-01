// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseKaspiPdf } from "./kaspi-pdf";

// End-to-end: real PDF bytes → pdf-parse/pdfjs → rows. Runs in plain Node
// (no DOMMatrix global), the same situation as a Vercel function.
describe("parseKaspiPdf (fixture PDF)", () => {
  it("reads the synthetic Kaspi statement without a native canvas", async () => {
    expect(typeof (globalThis as { DOMMatrix?: unknown }).DOMMatrix).toBe("undefined");

    const buffer = readFileSync(join(__dirname, "../../../tests/fixtures/kaspi-statement.pdf"));
    const rows = await parseKaspiPdf(buffer);

    expect(rows).toHaveLength(5);
    expect(rows[0]).toMatchObject({ date: "2026-11-22", amountTiyn: 185000, type: "expense" });
    expect(rows[1]).toMatchObject({ amountTiyn: 1050000, type: "income" });
    expect(rows[3]).toMatchObject({ rawOperation: "Перевод на свой счет", type: "internal" });
  });

  it("rejects (instead of crashing the module) on a non-PDF buffer", async () => {
    await expect(parseKaspiPdf(Buffer.from("not a pdf"))).rejects.toThrow();
  });

  it("falls back to plain text when the table has no ruled borders", async () => {
    const buffer = readFileSync(
      join(__dirname, "../../../tests/fixtures/kaspi-statement-borderless.pdf"),
    );
    const rows = await parseKaspiPdf(buffer);

    expect(rows).toHaveLength(5);
    expect(rows[0]).toMatchObject({ date: "2026-11-22", amountTiyn: 185000, type: "expense" });
    expect(rows[2]).toMatchObject({ amountTiyn: 9000000, description: "Аренда помещения" });
    expect(rows[3]).toMatchObject({ rawOperation: "Перевод на свой счет", type: "internal" });
    expect(rows[4]).toMatchObject({ amountTiyn: 4230000, type: "income" });
  });
});
