import io

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font
from openpyxl.worksheet.worksheet import Worksheet

from app.adapter.office.docx_cards import header_line
from app.domain.report import RunReport


def workbook(report: RunReport) -> bytes:
    book = Workbook()
    route = book.active
    assert route is not None
    route.title = "МК"
    route.append([header_line(report)])
    _rows(
        route,
        [
            "№ оп.",
            "Операция",
            "Код A05",
            "Рабочее место",
            "Оборудование ID",
            "Тпз, мин",
            "Тшт, мин",
            "Обоснование выбора",
        ],
        [
            [
                s.number,
                s.name,
                s.operation_id,
                s.workplace,
                s.machine_id,
                s.setup_min,
                s.piece_min,
                str(s.reason),
            ]
            for s in report.steps
        ],
    )
    cards = book.create_sheet("ОК")
    rows: list[list[object]] = []
    for card in report.cards:
        for plan in card.transitions:
            mode = plan.mode
            rows.append(
                [
                    card.number,
                    card.operation_id,
                    card.machine_id,
                    plan.number,
                    plan.action,
                    plan.tool.resource_id if plan.tool else "",
                    ", ".join(f.resource_id for f in plan.fixtures),
                    mode.mode_id if mode else "",
                    mode.rpm if mode else "",
                    mode.feed if mode else "",
                    mode.depth if mode and mode.depth else "",
                    mode.passes if mode else "",
                ]
            )
    _rows(
        cards,
        [
            "№ оп.",
            "Код A05",
            "Станок",
            "№ пер.",
            "Переход",
            "Инструмент",
            "Оснастка",
            "Режим",
            "n, об/мин",
            "F, мм/мин",
            "ap, мм",
            "Проходов",
        ],
        rows,
    )
    control = book.create_sheet("ОК-ТК")
    _rows(
        control,
        [
            "№",
            "Элемент",
            "Параметр",
            "Требование A02",
            "Критерий годности",
            "Средство",
            "Заключение",
        ],
        [
            [
                c.number,
                c.element_id,
                c.parameter,
                c.requirement_id,
                c.criterion,
                f"{c.instrument_id or ''} {c.instrument}",
                c.conclusion,
            ]
            for c in (report.control.controls if report.control else ())
        ],
    )
    forecast = book.create_sheet("Прогноз")
    _rows(
        forecast,
        ["Станок", "Время расчёта", "Горизонт, ч", "Риск", "Уровень", "Признаки"],
        [
            [
                r.machine_id,
                r.computed_at.isoformat(),
                r.horizon_h,
                r.probability,
                r.level,
                ", ".join(n for n, _ in r.drivers),
            ]
            for r in report.forecast.risks
        ],
    )
    buffer = io.BytesIO()
    book.save(buffer)
    return buffer.getvalue()


def _rows(sheet: Worksheet, header: list[str], rows: list[list[object]]) -> None:
    sheet.append(header)
    for cell in sheet[sheet.max_row]:
        cell.font = Font(bold=True)
    for row in rows:
        sheet.append(row)
    for column in sheet.columns:
        letter = column[0].column_letter
        width = max(len(str(c.value or "")) for c in column[1:]) if len(column) > 1 else 10
        sheet.column_dimensions[letter].width = min(max(width, 8), 60)
        for cell in column:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
