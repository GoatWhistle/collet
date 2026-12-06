import math

from benchs.parts.spec import MATERIAL, Counterbore, Hole, Ledge, PartSpec, Pocket


def _bolt_circle(start: int, center: float, radius: float, count: int) -> tuple[Hole, ...]:
    holes = []
    for index in range(count):
        angle = 2 * math.pi * index / count
        x = round(center + radius * math.cos(angle), 2)
        y = round(center + radius * math.sin(angle), 2)
        holes.append(Hole(element_id=f"H{start + index:02d}", x=x, y=y))
    return tuple(holes)


def _grid_pockets() -> tuple[Pocket, ...]:
    centers = [(x, y) for y in (43, 101) for x in (44, 104, 164)]
    return tuple(
        Pocket(element_id=f"P{n:02d}", x=x, y=y, width=52, length=50, depth=14, radius=6)
        for n, (x, y) in enumerate(centers, start=1)
    )


def _flange_holes() -> tuple[Hole, ...]:
    places = [(9, 9), (74, 9), (134, 9), (199, 9), (9, 72), (199, 72)]
    places += [(9, 135), (74, 135), (134, 135), (199, 135)]
    holes = [Hole(element_id=f"H{n:02d}", x=x, y=y) for n, (x, y) in enumerate(places, start=1)]
    holes.append(Hole(element_id="H11", x=40, y=9, precise=True))
    holes.append(Hole(element_id="H12", x=168, y=135, precise=True))
    return tuple(holes)


def _rail_holes() -> tuple[Hole, ...]:
    places = [(x, 8) for x in (20, 70, 120, 170, 220)] + [(x, 40) for x in (45, 95, 145, 195)]
    holes = [Hole(element_id=f"H{n:02d}", x=x, y=y) for n, (x, y) in enumerate(places, start=1)]
    holes.append(Hole(element_id="H10", x=12, y=24, precise=True))
    holes.append(Hole(element_id="H11", x=222, y=24, precise=True))
    return tuple(holes)


FLANGE_BOLTS = _bolt_circle(1, 60, 42, 6)

PANELS: tuple[PartSpec, ...] = (
    PartSpec(
        part_id="NP-08",
        name="Панель облегчённая",
        material=MATERIAL,
        size=(208, 144, 20),
        batch=6,
        elements=(
            "Шесть облегчающих карманов глубиной 14 мм с рёбрами 8 мм и дном 6 мм, "
            "десять крепёжных отверстий Ø6.6 по полке и два точных отверстия Ø10 под штифты."
        ),
        pockets=_grid_pockets(),
        holes=_flange_holes(),
    ),
    PartSpec(
        part_id="NP-09",
        name="Фланец опорный",
        material=MATERIAL,
        size=(120, 120, 18),
        batch=20,
        elements=(
            "Круглая выемка Ø50, шесть отверстий Ø6.6 по окружности Ø84 с цилиндрическими "
            "ступенями Ø16 со стороны A и два точных отверстия Ø10 под штифты."
        ),
        pockets=(Pocket(element_id="P01", x=60, y=60, width=50, length=50, depth=8, radius=25),),
        holes=(
            *FLANGE_BOLTS,
            Hole(element_id="H07", x=60, y=12, precise=True),
            Hole(element_id="H08", x=60, y=108, precise=True),
        ),
        counterbores=tuple(
            Counterbore(hole_id=hole.element_id, diameter=16, depth=4) for hole in FLANGE_BOLTS
        ),
    ),
    PartSpec(
        part_id="NP-10",
        name="Рейка пазовая",
        material=MATERIAL,
        size=(240, 48, 20),
        batch=10,
        elements=(
            "Паз 180 × 14 мм со скруглёнными концами, девять отверстий Ø6.6 в шахматном порядке, "
            "два точных отверстия Ø10 по оси паза и продольный уступ."
        ),
        pockets=(Pocket(element_id="P01", x=120, y=24, width=180, length=14, depth=8, radius=7),),
        holes=_rail_holes(),
        ledge=Ledge(width=6, depth=4),
    ),
)
