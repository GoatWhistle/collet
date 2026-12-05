from dataclasses import dataclass, field
from enum import StrEnum


class ToolKind(StrEnum):
    DRILL = "drill"
    REAMER = "reamer"
    MILL = "mill"
    CUTTER = "cutter"
    HAND_TOOL = "hand_tool"
    HOLDER = "holder"
    FIXTURE = "fixture"
    MEASURING = "measuring"
    OTHER = "other"


class Stage(StrEnum):
    ROUGH = "rough"
    FINISH = "finish"
    SINGLE = "single"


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
    datum: bool = False


@dataclass(frozen=True, slots=True, kw_only=True)
class ToolRole:
    resource_id: str
    kind: ToolKind
    holds: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True, kw_only=True)
class TransitionTraits:
    transition_id: str
    stage: Stage
    resetup: bool
    pre_ream: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class ShopPolicy:
    roles: OperationRoles = field(default_factory=OperationRoles)
    precision: Precision = field(default_factory=Precision)
    order: tuple[OrderRule, ...] = ()
    norm_topics: tuple[tuple[str, str], ...] = ()
    tools: tuple[ToolRole, ...] = ()
    transitions: tuple[TransitionTraits, ...] = ()
    machining_machines: tuple[str, ...] = ()
    sequence: tuple[str, ...] = ()
    finish_allowance_mm: float | None = None
    model: str = ""

    def tool_kind(self, resource_id: str) -> ToolKind:
        return next((t.kind for t in self.tools if t.resource_id == resource_id), ToolKind.OTHER)

    def holder_of(self, tool_id: str) -> tuple[str, ...]:
        return tuple(t.resource_id for t in self.tools if tool_id in t.holds)

    def traits(self, transition_id: str) -> TransitionTraits:
        return next(
            (t for t in self.transitions if t.transition_id == transition_id),
            TransitionTraits(
                transition_id=transition_id, stage=Stage.SINGLE, resetup=False, pre_ream=False
            ),
        )

    def rank(self, operation_id: str) -> tuple[int, str]:
        if operation_id in self.sequence:
            return self.sequence.index(operation_id), operation_id
        return len(self.sequence), operation_id


@dataclass(frozen=True, slots=True, kw_only=True)
class PolicySources:
    norms_name: str
    norms_text: str
    rules_name: str
    rules_text: str
