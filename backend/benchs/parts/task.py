from pathlib import Path

from docx import Document

from benchs.parts.spec import PartSpec

INTRO = (
    "Подготовьте маршрут изготовления, операционные карты, план технического контроля и прогноз "
    "риска отказа оборудования. Для размеров и требований используйте таблицу по этой детали. "
    "Общие правила, формы и данные станков приведены в папке «00_Общие_материалы»."
)
FORECAST = "28.11.2026 09:00 мск. Горизонт — 24 часа."


def _size(values: tuple[float, float, float]) -> str:
    return " × ".join(f"{v:g}" for v in values) + " мм"


def write_task(spec: PartSpec, path: Path) -> None:
    document = Document()
    document.add_heading("Производственное задание", level=1)
    document.add_paragraph(f"Команда 1  |  {spec.part_id}")
    document.add_paragraph(INTRO)
    rows = (
        ("Параметр", "Значение"),
        ("Деталь", f"{spec.part_id} · {spec.name}"),
        ("Материал", spec.material),
        ("Заготовка", f"Плита {_size(spec.blank)}"),
        ("Габариты детали", _size(spec.size)),
        ("Партия", f"{spec.batch} шт."),
        ("Элементы", spec.elements),
        ("Оснащение и режимы", "Справочники A05 и A06 в папке «00_Общие_материалы»."),
        ("Момент прогноза", FORECAST),
    )
    table = document.add_table(rows=len(rows), cols=2)
    table.style = "Table Grid"
    for row, (key, value) in zip(table.rows, rows, strict=True):
        row.cells[0].text = key
        row.cells[1].text = value
    document.save(str(path))
