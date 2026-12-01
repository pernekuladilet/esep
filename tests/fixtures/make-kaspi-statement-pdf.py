"""Generates tests/fixtures/kaspi-statement.pdf — a synthetic, anonymized
Kaspi-style statement (4-column ruled table: date | amount | operation |
details). No real data. Re-run with: python3 tests/fixtures/make-kaspi-statement-pdf.py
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

out = Path(__file__).with_name("kaspi-statement.pdf")
doc = SimpleDocTemplate(str(out), pagesize=A4, title="Выписка (тестовая)")
style = ParagraphStyle("t", fontName="DejaVu", fontSize=12)
table = Table(ROWS, colWidths=[70, 110, 140, 160])
table.setStyle(
    TableStyle(
        [
            ("FONTNAME", (0, 0), (-1, -1), "DejaVu"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, "#888888"),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]
    )
)
doc.build([Paragraph("Выписка по Kaspi Gold (тестовые данные)", style), Spacer(1, 12), table])
print(f"wrote {out}")
