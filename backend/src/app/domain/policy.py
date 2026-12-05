from dataclasses import dataclass, field
from enum import StrEnum


class OrderKind(StrEnum):
    REQUIRES = "requires"
    ORDER = "order"


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationRoles:
    transport: str | None = None
    deburr: str | None = None
    control: str | None = None

    @property
    def finishing(self) -> tuple[str, ...]:
        return tuple(o for o in (self.deburr, self.control, self.transport) if o)

    @property
    def mandatory(self) -> tuple[str, ...]:
        return tuple(o for o in (self.deburr, self.control) if o)


@dataclass(frozen=True, slots=True, kw_only=True)
class Precision:
    diameter_tolerance_mm: float | None = None
    roughness_um: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class OrderRule:
    before: str
    after: str
    kind: OrderKind
    source: str
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ShopPolicy:
    roles: OperationRoles = field(default_factory=OperationRoles)
    precision: Precision = field(default_factory=Precision)
    order: tuple[OrderRule, ...] = ()
    norm_topics: tuple[tuple[str, str], ...] = ()
    model: str = ""

    def topic_of(self, norm_id: str) -> str | None:
        return next((t for n, t in self.norm_topics if n == norm_id), None)


@dataclass(frozen=True, slots=True, kw_only=True)
class PolicySources:
    norms_name: str
    norms_text: str
    rules_name: str
    rules_text: str
