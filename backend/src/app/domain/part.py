from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from app.domain.policy import Precision


class Strategy(StrEnum):
    BASE = "base"
    ENVELOPE = "envelope"
    HOLE = "hole"
    POCKET = "pocket"
    STEP = "step"
    ABSENT = "absent"


@dataclass(frozen=True, slots=True, kw_only=True)
class Requirement:
    requirement_id: str
    part_id: str
    element_id: str
    feature_type: str
    locator: str
    x_mm: float | None
    y_mm: float | None
    z_mm: float | None
    parameter: str
    nominal: float
    lower_deviation: float | None
    upper_deviation: float | None
    unit: str
    reference_bases: tuple[str, ...]
    measurement_id: str | None
    note: str
    designation: str | None = None

    @property
    def is_designation(self) -> bool:
        return self.designation is not None

    @property
    def is_upper_limit(self) -> bool:
        return self.parameter.endswith("_макс") or self.parameter.endswith("_max")

    @property
    def limits(self) -> tuple[float | None, float]:
        if self.is_upper_limit:
            return None, self.nominal
        low = self.nominal + (self.lower_deviation or 0.0)
        high = self.nominal + (self.upper_deviation or 0.0)
        return round(low, 4), round(high, 4)

    @property
    def tolerance(self) -> float | None:
        low, high = self.limits
        return None if low is None else round(high - low, 4)


@dataclass(frozen=True, slots=True, kw_only=True)
class PartTask:
    part_id: str
    name: str
    material: str
    blank_mm: tuple[float, float, float]
    part_mm: tuple[float, float, float]
    batch: int
    elements: str
    forecast_at: datetime
    horizon_h: int


@dataclass(frozen=True, slots=True, kw_only=True)
class Element:
    element_id: str
    feature_type: str
    requirements: tuple[Requirement, ...]
    strategy: Strategy = Strategy.ABSENT
    precise: bool = False

    @property
    def anchor(self) -> tuple[float | None, float | None, float | None]:
        first = self.requirements[0]
        return first.x_mm, first.y_mm, first.z_mm

    def value(self, parameter: str) -> float | None:
        return next((r.nominal for r in self.requirements if r.parameter == parameter), None)

    @property
    def is_base(self) -> bool:
        return self.strategy == Strategy.BASE


def is_precise(element: Element, precision: Precision) -> bool:
    band, roughness = precision.diameter_tolerance_mm, precision.roughness_um
    for requirement in element.requirements:
        tolerance = requirement.tolerance
        if (
            band is not None
            and requirement.parameter.startswith("Диаметр")
            and tolerance is not None
            and tolerance <= band
        ):
            return True
        if (
            roughness is not None
            and requirement.parameter.startswith("Ra")
            and requirement.nominal <= roughness
        ):
            return True
    return False


def group_elements(requirements: tuple[Requirement, ...]) -> tuple[Element, ...]:
    order: list[str] = []
    grouped: dict[str, list[Requirement]] = {}
    for requirement in requirements:
        if requirement.element_id not in grouped:
            order.append(requirement.element_id)
            grouped[requirement.element_id] = []
        grouped[requirement.element_id].append(requirement)
    return tuple(
        Element(
            element_id=element_id,
            feature_type=_primary_type(grouped[element_id]),
            requirements=tuple(grouped[element_id]),
        )
        for element_id in order
    )


def _primary_type(requirements: list[Requirement]) -> str:
    secondary = {"Шероховатость", "Допуск формы"}
    for requirement in requirements:
        if requirement.feature_type not in secondary:
            return requirement.feature_type
    return requirements[0].feature_type
