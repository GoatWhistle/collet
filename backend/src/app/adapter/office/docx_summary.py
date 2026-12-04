from docx.document import Document as DocxDocument

from app.adapter.office.docx_cards import new_document, table, to_bytes
from app.domain.report import RunReport

LEVELS = {"low": "низкий", "medium": "средний", "high": "высокий"}


def summary(report: RunReport) -> bytes:
    document = new_document()
    task = report.task
    document.add_heading("Сводка исходных данных", level=1)
    table(
        document,
        ["Параметр", "Значение", "Источник"],
        [
            ["Деталь", f"{task.part_id} · {task.name}", "A03"],
            ["Материал", task.material, "A03"],
            ["Заготовка", " × ".join(f"{v:g}" for v in task.blank_mm) + " мм", "A03"],
            [
                "Габариты по модели",
                " × ".join(f"{v:g}" for v in report.geometry.size_mm) + " мм",
                f"A01 {report.geometry.source_file}",
            ],
            ["Партия", f"{task.batch} шт.", "A03"],
            [
                "Момент прогноза",
                f"{task.forecast_at:%d.%m.%Y %H:%M} (UTC+3), {task.horizon_h} ч",
                "A03",
            ],
        ],
    )
    document.add_heading("Элементы детали: модель ↔ требования", level=2)
    requirement_ids = {
        m.element_id: ", ".join(
            r.requirement_id for r in report.requirements if r.element_id == m.element_id
        )
        for m in report.geometry.matches
    }
    table(
        document,
        ["Элемент", "Тип", "Статус", "Поверхности STEP", "Как найден", "Строки A02"],
        [
            [
                m.element_id,
                m.feature_type,
                m.status.value,
                ", ".join(m.face_ids) or "—",
                m.evidence,
                requirement_ids.get(m.element_id, ""),
            ]
            for m in report.geometry.matches
        ],
    )
    _forecast(document, report)
    document.add_heading("Вопросы инженеру-технологу", level=2)
    if report.questions:
        for index, question in enumerate(report.questions, start=1):
            document.add_paragraph(f"{index}. {question.text}")
    else:
        document.add_paragraph("Вопросов нет: все операции обоснованы и назначены.")
    document.add_heading("Применённые нормативы и правила", level=2)
    table(
        document,
        ["Пункт", "Раздел", "Положение", "Где применено"],
        [[n.norm_id, n.section, n.text, n.applies_to] for n in report.norms],
    )
    return to_bytes(document)


def _forecast(from_docx: DocxDocument, report: RunReport) -> None:
    forecast = report.forecast
    from_docx.add_heading("Сводка прогноза отказов (форма A07_02)", level=2)
    from_docx.add_paragraph(
        f"Деталь {report.task.part_id}    Модель и версия {forecast.model_version}    "
        f"Время расчёта {report.task.forecast_at:%d.%m.%Y %H:%M} UTC+3"
    )
    used: dict[str, list[str]] = {}
    for step in report.steps:
        used.setdefault(step.machine_id, []).append(step.number)
    rows = []
    for risk in forecast.risks:
        drivers = ", ".join(name for name, _ in risk.drivers) or "—"
        effect = (
            f"назначен на операции {', '.join(used[risk.machine_id])}"
            if risk.machine_id in used
            else "не назначен"
        )
        rows.append(
            [
                risk.machine_id,
                str(risk.horizon_h),
                f"{risk.probability:.2f} / {LEVELS.get(risk.level, risk.level)}",
                drivers,
                effect,
            ]
        )
    table(
        from_docx,
        [
            "Станок ID",
            "Горизонт, ч",
            "Риск 0–1 / уровень",
            "Возможные признаки риска",
            "Влияние на рекомендацию",
        ],
        rows,
    )
    from_docx.add_paragraph(
        f"Границы уровней: низкий < 0,30 ≤ средний < 0,60 ≤ высокий. Метрика {forecast.metric_name} "
        f"= {forecast.metric_value:.3f} на отложенном периоде {forecast.test_period} "
        f"(базовая линия по вибрации {forecast.baseline_value:.3f}). "
        "Выбор станка: сначала доступность и применимость (A05), затем минимальный риск "
        "с учётом числа переустановов."
    )
    for note in forecast.notes:
        from_docx.add_paragraph(f"Примечание: {note}")
