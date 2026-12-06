from collections.abc import Iterator

from benchs.parts.rows import HOLE, POCKET, STEP, Row, row
from benchs.parts.spec import Hole, PartSpec, Pocket


def pocket_rows(pocket: Pocket, top: float) -> Iterator[Row]:
    at = (pocket.x, pocket.y, top - pocket.depth)
    for parameter, value, tolerance, bases in (
        ("Ширина_X", pocket.width, (-0.1, 0.1), "B"),
        ("Длина_Y", pocket.length, (-0.1, 0.1), "C"),
        ("Глубина_от_верха", pocket.depth, (-0.1, 0.1), "A"),
        ("X_центра", pocket.x, (-0.15, 0.15), "B"),
        ("Y_центра", pocket.y, (-0.15, 0.15), "C"),
        ("Радиус_скруглений", pocket.radius, (-0.2, 0.2), ""),
    ):
        yield row(
            pocket.element_id,
            "Глухой карман",
            POCKET,
            at,
            parameter,
            value,
            tolerance,
            "mm",
            bases,
            "INS-03",
        )
    yield row(
        pocket.element_id,
        "Шероховатость",
        "Дно кармана",
        at,
        "Ra_макс",
        3.2,
        None,
        "um",
        "",
        "INS-05",
    )


def hole_rows(hole: Hole, top: float) -> Iterator[Row]:
    at = (hole.x, hole.y, top)
    feature = "Сквозное отверстие"
    if hole.precise:
        yield row(
            hole.element_id, feature, HOLE, at, "Диаметр", "10.0", (0, 0.015), "mm", "", "INS-04"
        )
    else:
        yield row(
            hole.element_id,
            feature,
            HOLE,
            at,
            "Диаметр",
            hole.diameter,
            (-0.1, 0.1),
            "mm",
            "",
            "INS-03",
        )
    position = (-0.1, 0.1) if hole.precise else (-0.15, 0.15)
    yield row(hole.element_id, feature, HOLE, at, "X_оси", hole.x, position, "mm", "B", "INS-03")
    yield row(hole.element_id, feature, HOLE, at, "Y_оси", hole.y, position, "mm", "C", "INS-03")
    if hole.precise:
        yield row(
            hole.element_id,
            "Шероховатость",
            "Цилиндрическая поверхность",
            at,
            "Ra_макс",
            1.6,
            None,
            "um",
            "",
            "INS-05",
        )


def feature_rows(spec: PartSpec) -> Iterator[Row]:
    x, _, z = spec.size
    for pocket in spec.pockets:
        yield from pocket_rows(pocket, z)
    for hole in spec.holes:
        yield from hole_rows(hole, z)
    for bore in spec.counterbores:
        hole = spec.hole(bore.hole_id)
        element = f"{hole.element_id}-S"
        at = (hole.x, hole.y, 0)
        locator = STEP.format(hole=hole.element_id)
        yield row(
            element,
            "Цилиндрическая ступень",
            locator,
            at,
            "Диаметр_ступени",
            bore.diameter,
            (-0.1, 0.1),
            "mm",
            "A|B|C",
            "INS-03",
        )
        yield row(
            element,
            "Цилиндрическая ступень",
            locator,
            at,
            "Глубина_от_A",
            bore.depth,
            (-0.1, 0.1),
            "mm",
            "A|B|C",
            "INS-03",
        )
        yield row(
            element,
            "Расположение",
            f"Плоскость A; ось {element}",
            at,
            f"Смещение_центров_относительно_{hole.element_id}_макс",
            0.1,
            None,
            "mm",
            "A|B|C",
            "INS-03",
            "Модуль разности координат центров XY",
        )
    if spec.ledge is not None:
        ledge = spec.ledge
        at = (x - ledge.width, None, z - ledge.depth)
        locator = "По всей длине Y на верхней стороне у торца Xmax"
        yield row(
            "S01",
            "Продольный уступ",
            locator,
            at,
            "Ширина_от_торца_Xmax",
            ledge.width,
            (-0.1, 0.1),
            "mm",
            "A|B",
            "INS-03",
        )
        yield row(
            "S01",
            "Продольный уступ",
            locator,
            at,
            "Глубина_от_верха",
            ledge.depth,
            (-0.1, 0.1),
            "mm",
            "A|B",
            "INS-03",
        )
