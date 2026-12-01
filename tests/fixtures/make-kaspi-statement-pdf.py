"""Generates synthetic, anonymized Kaspi-style statements (4 columns: date |
amount | operation | details). No real data.
- kaspi-statement.pdf: ruled table (cell borders) — read via table detection.
- kaspi-statement-borderless.pdf: same rows, no borders, 4-digit years,
  U+2212 minus — read via the plain-text fallback. Re-run with: python3 tests/fixtures/make-kaspi-statement-pdf.py
Requires reportlab and the DejaVu Sans font (for Cyrillic and the ₸ sign)."""
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle

pdfmetrics.registerFont(TTFont("DejaVu", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))

ROWS = [
    ["Дата", "Сумма", "Операция", "Детали"],
    ["22.11.26", "- 1 850,00 ₸", "Покупка", "SMALL"],
    ["21.11.26", "+ 10 500,00 ₸", "Пополнение", "Асхат М."],
    ["20.11.26", "- 90 000,00 ₸", "Покупка", "Аренда помещения"],
    ["19.11.26", "- 5 000,00 ₸", "Перевод на свой счет", "Kaspi Депозит"],
    ["18.11.26", "+ 42 300,00 ₸", "Пополнение", "Kaspi QR"],
]

def build(name, rows, grid):
    out = Path(__file__).with_name(name)
    doc = SimpleDocTemplate(str(out), pagesize=A4, title="Выписка (тестовая)")
    style = ParagraphStyle("t", fontName="DejaVu", fontSize=12)
    table = Table(rows, colWidths=[70, 110, 140, 160])
    commands = [
        ("FONTNAME", (0, 0), (-1, -1), "DejaVu"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]
    if grid:
        commands.append(("GRID", (0, 0), (-1, -1), 0.5, "#888888"))
    table.setStyle(TableStyle(commands))
    doc.build([Paragraph("Выписка по Kaspi Gold (тестовые данные)", style), Spacer(1, 12), table])
    print(f"wrote {out}")


build("kaspi-statement.pdf", ROWS, grid=True)
BORDERLESS = [ROWS[0]] + [
    [r[0][:6] + "20" + r[0][6:], r[1].replace("- ", "\u2212 "), r[2], r[3]] for r in ROWS[1:]
]
build("kaspi-statement-borderless.pdf", BORDERLESS, grid=False)
