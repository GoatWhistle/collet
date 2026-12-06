from dataclasses import dataclass


@dataclass(frozen=True, slots=True, kw_only=True)
class Pocket:
    element_id: str
    x: float
    y: float
    width: float
    length: float
    depth: float
    radius: float


@dataclass(frozen=True, slots=True, kw_only=True)
class Hole:
    element_id: str
    x: float
    y: float
    precise: bool = False

    @property
    def diameter(self) -> float:
        return 10.0 if self.precise else 6.6


@dataclass(frozen=True, slots=True, kw_only=True)
class Counterbore:
    hole_id: str
    diameter: float
    depth: float


@dataclass(frozen=True, slots=True, kw_only=True)
class Ledge:
    width: float
    depth: float


@dataclass(frozen=True, slots=True, kw_only=True)
class PartSpec:
    part_id: str
    name: str
    material: str
    size: tuple[float, float, float]
    batch: int
    elements: str
    pockets: tuple[Pocket, ...] = ()
    holes: tuple[Hole, ...] = ()
    counterbores: tuple[Counterbore, ...] = ()
    ledge: Ledge | None = None

    @property
    def blank(self) -> tuple[float, float, float]:
        x, y, z = self.size
        return x + 4, y + 4, z + 4

    def hole(self, element_id: str) -> Hole:
        return next(h for h in self.holes if h.element_id == element_id)


MATERIAL = "EN AW-6082 T6"
