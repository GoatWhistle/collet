from collections.abc import Callable, Sequence
from datetime import datetime
from typing import Protocol, Self

from app.domain.day_ahead import DayAheadSample
from app.domain.forecast import Sample
from app.domain.geometry import Shape
from app.domain.inference import Completion, StructuredRequest
from app.domain.part import Requirement
from app.domain.policy import PolicySources, ShopPolicy
from app.domain.reference import (
    Catalog,
    CuttingMode,
    Machine,
    MachineEvent,
    Operation,
    Reading,
    Resource,
    Transition,
)
from app.domain.report import RunReport
from app.domain.vibration import VelocityAnalysis
from app.usecase.dto import (
    CaseFile,
    DayAheadMetrics,
    DocumentFile,
    DocumentInfo,
    JsonObject,
    MachineHistory,
    NewPart,
    PartFiles,
    PartSummary,
    RunRecord,
    RunSummary,
    StoredBriefing,
    StoredMessage,
    StoredModel,
    TrainedModel,
)

type LogValue = str | int | float | bool | None


class Logger(Protocol):
    def info(self, event: str, **fields: LogValue) -> None: ...

    def warning(self, event: str, **fields: LogValue) -> None: ...

    def error(
        self, event: str, *, exc: BaseException | None = None, **fields: LogValue
    ) -> None: ...


class LanguageModel(Protocol):
    async def complete(self, request: StructuredRequest) -> Completion: ...


class StepModelReader(Protocol):
    def read(self, text: str) -> Shape: ...


class CaseFileReader(Protocol):
    def requirements(self, data: bytes) -> tuple[Requirement, ...]: ...

    def readings(self, data: bytes) -> tuple[Reading, ...]: ...

    def events(self, data: bytes) -> tuple[MachineEvent, ...]: ...

    def availability(self, data: bytes) -> dict[str, bool]: ...

    def machines(self, data: bytes) -> tuple[Machine, ...]: ...

    def operations(self, data: bytes) -> tuple[Operation, ...]: ...

    def transitions(self, data: bytes) -> tuple[Transition, ...]: ...

    def resources(self, data: bytes) -> tuple[Resource, ...]: ...

    def modes(self, data: bytes) -> tuple[CuttingMode, ...]: ...

    def document_text(self, data: bytes) -> str: ...


class FailureExamples(Protocol):
    def examples(self) -> Sequence[Sample]: ...


class ForecastTrainer(Protocol):
    async def fit(self, train: Sequence[Sample], test: Sequence[Sample]) -> TrainedModel: ...

    async def walk_forward(
        self, samples: Sequence[DayAheadSample], test_starts: Sequence[datetime]
    ) -> DayAheadMetrics: ...


class VelocityAnalyzer(Protocol):
    async def analyze(
        self, name: str, data: bytes, norm: tuple[str, bytes] | None = None
    ) -> VelocityAnalysis: ...


class VibrationRecordings(Protocol):
    def names(self) -> tuple[str, ...]: ...

    def read(self, name: str) -> bytes: ...


class DocumentRenderer(Protocol):
    async def render(self, report: RunReport, shape: Shape) -> tuple[DocumentFile, ...]: ...


class CaseLibrary(Protocol):
    def parts(self) -> tuple[str, ...]: ...

    def part_files(self, part: str) -> tuple[CaseFile, ...] | None: ...

    def reference_files(self) -> tuple[CaseFile, ...]: ...


class ReferenceRepository(Protocol):
    async def replace_catalog(
        self, catalog: Catalog, sources: PolicySources, at: datetime
    ) -> None: ...

    async def replace_shop_rules(
        self, catalog: Catalog, sources: PolicySources, at: datetime
    ) -> None: ...

    async def policy_sources(self) -> PolicySources | None: ...

    async def save_policy(self, policy: ShopPolicy) -> None: ...

    async def catalog(self) -> Catalog | None: ...


class MachineDataRepository(Protocol):
    async def add_readings(self, readings: Sequence[Reading]) -> int: ...

    async def add_events(self, events: Sequence[MachineEvent]) -> int: ...

    async def history(self) -> MachineHistory: ...


class ForecastModelRepository(Protocol):
    async def save(self, model: StoredModel) -> None: ...

    async def latest(self) -> StoredModel | None: ...


class RunRepository(Protocol):
    async def save(self, record: RunRecord, documents: Sequence[DocumentFile]) -> None: ...

    async def replace(self, record: RunRecord, documents: Sequence[DocumentFile]) -> None: ...

    async def lineage(self, run_id: str) -> list[str]: ...

    async def get(self, run_id: str) -> RunRecord | None: ...

    async def report(self, run_id: str) -> JsonObject | None: ...

    async def recent(self, limit: int) -> list[RunSummary]: ...

    async def documents(self, run_id: str) -> list[DocumentInfo]: ...

    async def document(self, run_id: str, kind: str) -> DocumentFile | None: ...


class BriefingRepository(Protocol):
    async def save(self, briefing: StoredBriefing) -> None: ...

    async def get(self, run_id: str) -> StoredBriefing | None: ...


class MessageRepository(Protocol):
    async def add(self, message: StoredMessage) -> None: ...

    async def thread(self, thread_id: str) -> list[StoredMessage]: ...


class PartRepository(Protocol):
    async def summaries(self) -> list[PartSummary]: ...

    async def get(self, part_id: str) -> PartSummary | None: ...

    async def files(self, part_id: str) -> PartFiles | None: ...

    async def add(self, part: NewPart) -> bool: ...

    async def replace_case_parts(self, parts: Sequence[NewPart]) -> None: ...

    async def delete(self, part_id: str) -> bool: ...


class EquipmentRepository(Protocol):
    async def add_machine(self, machine: Machine, like_machine_id: str | None) -> bool: ...

    async def set_available(self, machine_id: str, available: bool) -> bool: ...

    async def set_load(self, machine_id: str, load_pct: float) -> bool: ...

    async def delete_machine(self, machine_id: str) -> bool: ...

    async def add_resource(self, resource: Resource) -> bool: ...

    async def delete_resource(self, resource_id: str) -> bool: ...


class UnitOfWork(Protocol):
    @property
    def reference(self) -> ReferenceRepository: ...

    @property
    def machine_data(self) -> MachineDataRepository: ...

    @property
    def models(self) -> ForecastModelRepository: ...

    @property
    def runs(self) -> RunRepository: ...

    @property
    def briefings(self) -> BriefingRepository: ...

    @property
    def messages(self) -> MessageRepository: ...

    @property
    def parts(self) -> PartRepository: ...

    @property
    def equipment(self) -> EquipmentRepository: ...

    async def __aenter__(self) -> Self: ...

    async def __aexit__(self, *exc: object) -> None: ...

    async def commit(self) -> None: ...


type UnitOfWorkFactory = Callable[[], UnitOfWork]
type Clock = Callable[[], datetime]
type IdFactory = Callable[[], str]
