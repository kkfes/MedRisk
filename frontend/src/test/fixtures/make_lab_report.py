"""Write lab-report.pdf, a made-up laboratory report for the tests and the demonstration.

Needs reportlab and the DejaVu fonts: python make_lab_report.py
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
ROWS = [
    ("Общий анализ крови", "", "", ""),
    ("Гемоглобин (HGB)", "108 ↓", "г/л", "120 - 140"),
    ("Гематокрит (HCT)", "38,2", "%", "35,0 - 47,0"),
    ("Эритроциты (RBC)", "4,31", "10<super>12</super>/л", "3,80 - 5,10"),
    ("Среднее содержание гемоглобина в эритроците (MCH)", "25,1", "пг", "27,0 - 34,0"),
    ("Лейкоциты (WBC)", "6,4", "10<super>9</super>/л", "4,0 - 9,0"),
    ("Тромбоциты (PLT)", "265", "10<super>9</super>/л", "180 - 320"),
    ("СОЭ", "12", "мм/ч", "2 - 15"),
    ("Биохимический анализ крови", "", "", ""),
    ("Глюкоза", "7,3 ↑", "ммоль/л", "3,9 - 6,1"),
    ("Гликированный гемоглобин (HbA1c)", "6,7", "%", "&lt; 6,0"),
    ("Холестерин общий", "6,42 ↑", "ммоль/л", "&lt; 5,2"),
    ("Холестерин липопротеинов высокой плотности (ЛПВП)", "1,08", "ммоль/л", "&gt; 1,2"),
    ("Холестерин липопротеинов низкой плотности (ЛПНП)", "4,31 ↑", "ммоль/л", "&lt; 3,0"),
    ("Триглицериды", "2,10 ↑", "ммоль/л", "&lt; 1,7"),
    ("Аланинаминотрансфераза (АЛТ)", "24", "Ед/л", "до 33"),
    ("Креатинин", "71", "мкмоль/л", "44 - 80"),
    ("Билирубин прямой", "2,1", "мкмоль/л", "&lt; 5,0"),
    ("Билирубин общий", "9,8", "мкмоль/л", "3,4 - 20,5"),
    ("25-OH витамин D", "17,4", "нг/мл", "30 - 100"),
    ("С-реактивный белок (СРБ)", "&lt; 0,6", "мг/л", "0 - 5"),
    ("Общий анализ мочи", "", "", ""),
    ("Глюкоза", "0", "ммоль/л", "0 - 0,8"),
    ("Лейкоциты", "1-2", "в п/зр", "0 - 5"),
]


def main() -> None:
    pdfmetrics.registerFont(TTFont("DejaVu", FONT))
    style = ParagraphStyle("cell", fontName="DejaVu", fontSize=8.5, leading=11)
    head = ("Показатель", "Результат", "Ед. изм.", "Референсные значения")
    table = Table(
        [[Paragraph(cell, style) for cell in row] for row in (head, *ROWS)],
        colWidths=(185, 80, 80, 130),
    )
    table.setStyle([("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.lightgrey)])
    path = Path(__file__).with_name("lab-report.pdf")
    title = "Вымышленный образец. Не является результатом реального пациента."
    lines = (title, "Пол: Ж    Возраст: 52", "Дата взятия: 12.12.2026 08:15")
    content = [Paragraph(line, style) for line in lines]
    SimpleDocTemplate(str(path), pagesize=A4, invariant=1).build([*content, Spacer(0, 10), table])


if __name__ == "__main__":
    main()
