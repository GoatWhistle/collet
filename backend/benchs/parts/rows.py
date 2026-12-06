from collections.abc import Iterator

from benchs.parts.spec import PartSpec

CALIPER_LIMIT_MM = 150
POCKET = "Открыт со стороны z=T. Координаты плоского дна и центра"
HOLE = "Ось параллельна Z. Координаты центра на верхней плоскости"
STEP = "Открыта со стороны A. Общая номинальная ось с {hole}"

type Row = tuple[str, ...]


def number(value: float | None) -> str:
    if value is None:
        return ""
    return str(int(value)) if float(value).is_integer() else str(value)


def row(
    element: str,
    feature: str,
    locator: str,
    at: tuple[float | None, float | None, float | None],
    parameter: str,
    nominal: str | float,
    tolerance: tuple[float, float] | None,
    unit: str,
    bases: str,
    instrument: str,
    note: str = "",
) -> Row:
    low, high = ("", "") if tolerance is None else (number(tolerance[0]), number(tolerance[1]))
    value = nominal if isinstance(nominal, str) else number(nominal)
    return (
        element,
        feature,
        locator,
        *map(number, at),
        parameter,
        value,
        low,
        high,
        unit,
        bases,
        instrument,
        note,
    )


def bases(spec: PartSpec) -> Iterator[Row]:
    x, y, z = spec.size
    yield row(
        "A",
        "Базовая поверхность",
        "Нижняя плоскость z=0",
        (None, None, 0),
        "Обозначение базы",
        "A",
        None,
        "",
        "",
        "INS-03",
        "База исходных размеров",
    )
    yield row(
        "B",
        "Базовая поверхность",
        "Боковая плоскость x=0",
        (0, None, None),
        "Обозначение базы",
        "B",
        None,
        "",
        "A",
        "INS-03",
        "Отсчёт координат X",
    )
    yield row(
        "C",
        "Базовая поверхность",
        "Боковая плоскость y=0",
        (None, 0, None),
        "Обозначение базы",
        "C",
        None,
        "",
        "A|B",
        "INS-03",
        "Отсчёт координат Y",
    )
    yield row(
        "A",
        "Допуск формы",
        "Нижняя плоскость z=0",
        (None, None, 0),
        "Плоскостность_макс",
        0.1,
        None,
        "mm",
        "",
        "INS-03",
        "Предельное значение",
    )
    yield row(
        "A",
        "Шероховатость",
        "Нижняя плоскость z=0",
        (None, None, 0),
        "Ra_макс",
        3.2,
        None,
        "um",
        "",
        "INS-05",
    )
    size_tool = "INS-01" if max(x, y) <= CALIPER_LIMIT_MM else "INS-03"
    yield row(
        "E01",
        "Габарит",
        "От B (x=0) до противоположной плоскости",
        (x, None, None),
        "Габарит_X",
        x,
        (-0.15, 0.15),
        "mm",
        "B",
        size_tool,
    )
    yield row(
        "E01",
        "Габарит",
        "От C (y=0) до противоположной плоскости",
        (None, y, None),
        "Габарит_Y",
        y,
        (-0.15, 0.15),
        "mm",
        "C",
        size_tool,
    )
    yield row(
        "E01",
        "Габарит",
        "От A (z=0) до верхней плоскости",
        (None, None, z),
        "Толщина_Z",
        z,
        (-0.1, 0.1),
        "mm",
        "A",
        "INS-02",
    )
