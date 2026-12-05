from dataclasses import dataclass
from enum import StrEnum

from app.domain.part import Element, Strategy

POSITION_TOLERANCE_MM = 0.05
SIZE_TOLERANCE_MM = 0.05


class MatchStatus(StrEnum):
    MATCHED = "matched"
    MISMATCH = "mismatch"
    MISSING = "missing"


class Side(StrEnum):
    TOP = "top"
    BOTTOM = "bottom"
    PERIMETER = "perimeter"
    BOTH = "both"


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementMatch:
    element_id: str
    feature_type: str
    status: MatchStatus
    face_ids: tuple[str, ...]
    side: Side
    depth_mm: float | None
    measured: tuple[tuple[str, float], ...]
    evidence: str
    strategy: Strategy = Strategy.ABSENT
    reason: str = ""


def match_result(
    element: Element,
    status: MatchStatus,
    faces: tuple[str, ...],
    side: Side,
    evidence: str,
    depth: float | None = None,
    measured: tuple[tuple[str, float], ...] = (),
) -> ElementMatch:
    return ElementMatch(
        element_id=element.element_id,
        feature_type=element.feature_type,
        status=status,
        face_ids=faces,
        side=side,
        depth_mm=depth,
        measured=measured,
        evidence=evidence,
    )


def fits(element: Element, measured: tuple[tuple[str, float], ...]) -> bool:
    for name, value in measured:
        for requirement in element.requirements:
            if requirement.parameter != name or requirement.is_upper_limit:
                continue
            low, high = requirement.limits
            if low is not None and not low - SIZE_TOLERANCE_MM <= value <= high + SIZE_TOLERANCE_MM:
                return False
    return True
