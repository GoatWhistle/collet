import io

from docx import Document
from docx.document import Document as DocxDocument
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.shared import Cm, Pt

from app.domain.machining import TransitionPlan
from app.domain.report import OperationCard, RunReport


def new_document(landscape: bool = True) -> DocxDocument:
    document = Document()
    section = document.sections[0]
    if landscape:
        section.orientation = WD_ORIENT.LANDSCAPE
        section.page_width, section.page_height = section.page_height, section.page_width
    for margin in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(section, margin, Cm(1.5))
    style = document.styles["Normal"]
    style.font.name = "Arial"
    style.font.size = Pt(9)
    return document


def table(document: DocxDocument, header: list[str], rows: list[list[str]]) -> None:
    grid = document.add_table(rows=1, cols=len(header))
    grid.style = "Table Grid"
    for cell, text in zip(grid.rows[0].cells, header, strict=True):
        cell.text = text
        for run in cell.paragraphs[0].runs:
            run.bold = True
    for values in rows:
        cells = grid.add_row().cells
        for cell, text in zip(cells, values, strict=True):
            cell.text = text


def to_bytes(document: DocxDocument) -> bytes:
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def header_line(report: RunReport) -> str:
    task = report.task
    blank = " × ".join(f"{v:g}" for v in task.blank_mm)
    return (
        f"Деталь {task.part_id} · {task.name}    Материал {task.material}    "
        f"Заготовка {blank} мм    Партия {task.batch} шт."
    )


def route_card(report: RunReport) -> bytes:
    document = new_document()
    document.add_heading("Маршрутная карта (МК)", level=1)
    document.add_paragraph(header_line(report))
    rows = []
    for step in report.steps:
        linked = (
            "МК"
            if step.kind == "transport"
            else (f"ОК-ТК-{step.number}" if step.kind == "control" else f"ОК-{step.number}")
        )
        rows.append(
            [
                step.number,
                f"{step.name} / {step.operation_id}",
                step.workplace,
                step.machine_id,
                f"{step.setup_min:g}",
                f"{step.piece_min:g}",
                linked,
            ]
        )
    table(
        document,
        [
            "№ оп.",
            "Операция и код A05",
            "Рабочее место",
            "Оборудование ID",
            "Тпз на партию, мин",
            "Тшт, мин",
            "Связанная карта",
        ],
        rows,
    )
    total_setup = sum(s.setup_min for s in report.steps)
    total_piece = sum(s.piece_min for s in report.steps)
    document.add_paragraph(
        f"Итого: Тпз {total_setup:g} мин, Тшт {total_piece:g} мин; на партию "
        f"{total_setup + total_piece * report.task.batch:g} мин. Источник норм: A05_02."
    )
    if report.blocked:
        document.add_heading("Операции, которые нельзя назначить", level=2)
        for blocked in report.blocked:
            document.add_paragraph(f"{blocked.operation_id} {blocked.name}: {blocked.reason}")
    return to_bytes(document)


def operation_cards(report: RunReport) -> bytes:
    document = new_document()
    moving = {s.number for s in report.steps if s.kind == "transport"}
    for card in report.cards:
        if card.number in moving:
            continue
        _operation_card(document, report, card)
        document.add_section(WD_SECTION.NEW_PAGE)
    if report.control is not None:
        _control_card(document, report, report.control)
    return to_bytes(document)


def _operation_card(document: DocxDocument, report: RunReport, card: OperationCard) -> None:
    document.add_heading(f"Операционная карта ОК-{card.number}", level=1)
    document.add_paragraph(
        f"Деталь {report.task.part_id}    № операции {card.number} ({card.operation_id} "
        f"{card.name})    Станок {card.machine_id}    Установ и базы: {card.setup}"
    )
    controls = "; ".join(f"{c.element_id} {c.parameter} {c.criterion}" for c in card.controls)
    table(
        document,
        [
            "№ пер.",
            "Содержание перехода",
            "Оснастка и инструмент",
            "Режимы n / F / ap",
            "Требование и контроль",
        ],
        [
            [p.number, p.action, _tooling(p), _mode(p), controls if i == 0 else ""]
            for i, p in enumerate(card.transitions)
        ],
    )
    if card.sketch:
        document.add_paragraph(f"Эскиз операции: {card.sketch} (файл sketch.pdf).")
    document.add_paragraph(
        "Источники: переходы A05_03, оснастка A06_01, режимы A06_02, требования A02. "
        f"Контроль после операции: см. ОК-ТК-{report.control.number if report.control else '—'}."
    )


def _control_card(document: DocxDocument, report: RunReport, card: OperationCard) -> None:
    document.add_heading(f"Операционная карта технического контроля ОК-ТК-{card.number}", level=1)
    document.add_paragraph(
        f"Деталь {report.task.part_id}    № операции {card.number}    Рабочее место "
        f"{card.machine_id}    Установ: {card.setup}"
    )
    table(
        document,
        [
            "№ пер.",
            "Элемент и параметр",
            "Критерий годности",
            "Метод и средство",
            "Результат / заключение",
        ],
        [
            [
                c.number,
                f"{c.element_id}, {c.parameter} ({c.requirement_id})",
                c.criterion,
                f"{c.instrument_id or '—'} {c.instrument}",
                c.conclusion,
            ]
            for c in card.controls
        ],
    )


def _tooling(plan: TransitionPlan) -> str:
    parts = []
    if plan.tool is not None:
        parts.append(f"{plan.tool.resource_id} {plan.tool.description}")
    if plan.holder is not None:
        parts.append(plan.holder.resource_id)
    parts.extend(f.resource_id for f in plan.fixtures)
    return ", ".join(parts) or "—"


def _mode(plan: TransitionPlan) -> str:
    mode = plan.mode
    if mode is None:
        return "—"
    depth = f"{mode.depth:g} мм × {mode.passes}" if mode.depth is not None else "—"
    return f"{mode.rpm:g} об/мин / {mode.feed:g} мм/мин / {depth} ({mode.mode_id})"
