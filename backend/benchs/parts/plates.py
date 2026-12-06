from benchs.parts.spec import MATERIAL, Counterbore, Hole, Ledge, PartSpec, Pocket

PLATES: tuple[PartSpec, ...] = (
    PartSpec(
        part_id="NP-05",
        name="Плита переходная",
        material=MATERIAL,
        size=(150, 100, 18),
        batch=16,
        elements=(
            "Два кармана с плоским дном, шесть сквозных отверстий Ø6.6, "
            "два точных отверстия Ø10 под штифты и продольный уступ."
        ),
        pockets=(
            Pocket(element_id="P01", x=50, y=50, width=56, length=40, depth=6, radius=5),
            Pocket(element_id="P02", x=112, y=50, width=32, length=50, depth=4, radius=5),
        ),
        holes=(
            Hole(element_id="H01", x=12, y=12),
            Hole(element_id="H02", x=50, y=12),
            Hole(element_id="H03", x=130, y=12),
            Hole(element_id="H04", x=12, y=88),
            Hole(element_id="H05", x=50, y=88),
            Hole(element_id="H06", x=130, y=88),
            Hole(element_id="H07", x=87, y=12, precise=True),
            Hole(element_id="H08", x=87, y=88, precise=True),
        ),
        ledge=Ledge(width=8, depth=3),
    ),
    PartSpec(
        part_id="NP-06",
        name="Корпус фиксатора",
        material=MATERIAL,
        size=(210, 120, 20),
        batch=12,
        elements=(
            "Глубокий карман с плоским дном, четыре крепёжных отверстия Ø6.6 "
            "с цилиндрическими ступенями со стороны A и два точных отверстия Ø10."
        ),
        pockets=(Pocket(element_id="P01", x=105, y=60, width=110, length=56, depth=10, radius=6),),
        holes=(
            Hole(element_id="H01", x=20, y=20),
            Hole(element_id="H02", x=190, y=20),
            Hole(element_id="H03", x=20, y=100),
            Hole(element_id="H04", x=190, y=100),
            Hole(element_id="H05", x=105, y=16, precise=True),
            Hole(element_id="H06", x=105, y=104, precise=True),
        ),
        counterbores=tuple(
            Counterbore(hole_id=f"H0{n}", diameter=16, depth=4) for n in range(1, 5)
        ),
    ),
    PartSpec(
        part_id="NP-07",
        name="Плита основания",
        material=MATERIAL,
        size=(240, 210, 16),
        batch=8,
        elements=(
            "Три кармана с плоским дном, восемь сквозных отверстий Ø6.6, "
            "два точных отверстия Ø10 и продольный уступ."
        ),
        pockets=(
            Pocket(element_id="P01", x=60, y=105, width=70, length=90, depth=5, radius=5),
            Pocket(element_id="P02", x=150, y=105, width=50, length=90, depth=5, radius=5),
            Pocket(element_id="P03", x=205, y=160, width=30, length=40, depth=3, radius=5),
        ),
        holes=(
            Hole(element_id="H01", x=15, y=15),
            Hole(element_id="H02", x=110, y=15),
            Hole(element_id="H03", x=215, y=15),
            Hole(element_id="H04", x=15, y=195),
            Hole(element_id="H05", x=110, y=195),
            Hole(element_id="H06", x=215, y=195),
            Hole(element_id="H07", x=15, y=105),
            Hole(element_id="H08", x=110, y=105),
            Hole(element_id="H09", x=205, y=60, precise=True),
            Hole(element_id="H10", x=205, y=105, precise=True),
        ),
        ledge=Ledge(width=10, depth=2),
    ),
)
