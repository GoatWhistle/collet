from dataclasses import dataclass, replace

from app.domain.errors import DemoPartNotFound, DocumentNotFound, RunNotFound
from app.domain.geometry import Shape
from app.usecase.case_folders import CaseFolders
from app.usecase.dto import DocumentFile, DocumentInfo, JsonObject, JsonValue, RunInputs, RunSummary
from app.usecase.interface import CaseLibrary, StepModelReader, UnitOfWorkFactory
from app.usecase.pipeline import RunPipeline


@dataclass(frozen=True, slots=True, kw_only=True)
class StepChange:
    operation_id: str
    before: str | None
    after: str | None
    change: str


@dataclass(frozen=True, slots=True, kw_only=True)
class RunComparison:
    base_run_id: str
    other_run_id: str
    availability_changes: tuple[tuple[str, bool, bool], ...]
    steps: tuple[StepChange, ...]
    blocked_before: tuple[str, ...]
    blocked_after: tuple[str, ...]
    questions_before: int
    questions_after: int


class RunQueries:
    def __init__(self, uow: UnitOfWorkFactory) -> None:
        self._uow = uow

    async def report(self, run_id: str) -> JsonObject:
        async with self._uow() as uow:
            report = await uow.runs.report(run_id)
        if report is None:
            raise RunNotFound()
        return report

    async def recent(self, limit: int = 30) -> list[RunSummary]:
        async with self._uow() as uow:
            return await uow.runs.recent(limit)

    async def documents(self, run_id: str) -> list[DocumentInfo]:
        await self.report(run_id)
        async with self._uow() as uow:
            return await uow.runs.documents(run_id)

    async def document(self, run_id: str, kind: str) -> DocumentFile:
        async with self._uow() as uow:
            document = await uow.runs.document(run_id, kind)
        if document is None:
            raise DocumentNotFound()
        return document

    async def compare(self, base_run_id: str, other_run_id: str) -> RunComparison:
        base = await self.report(base_run_id)
        other = await self.report(other_run_id)
        before = _assignments(base)
        after = _assignments(other)
        changes: list[StepChange] = []
        for operation_id in dict.fromkeys([*before, *after]):
            old, new = before.get(operation_id), after.get(operation_id)
            if old == new:
                continue
            kind = "added" if old is None else "removed" if new is None else "reassigned"
            changes.append(
                StepChange(operation_id=operation_id, before=old, after=new, change=kind)
            )
        return RunComparison(
            base_run_id=base_run_id,
            other_run_id=other_run_id,
            availability_changes=_availability_changes(base, other),
            steps=tuple(changes),
            blocked_before=_blocked(base),
            blocked_after=_blocked(other),
            questions_before=_count(base, "questions"),
            questions_after=_count(other, "questions"),
        )


class RerunPipeline:
    def __init__(self, uow: UnitOfWorkFactory, pipeline: RunPipeline) -> None:
        self._uow = uow
        self._pipeline = pipeline

    async def execute(
        self, run_id: str, availability: dict[str, bool], load: dict[str, float] | None = None
    ) -> str:
        async with self._uow() as uow:
            record = await uow.runs.get(run_id)
        if record is None:
            raise RunNotFound()
        merged = {**record.inputs.availability, **availability}
        loads = {**record.inputs.load, **(load or {})}
        inputs: RunInputs = replace(record.inputs, availability=merged, load=loads)
        return await self._pipeline.execute(inputs, parent_run_id=run_id)


class PartGeometry:
    def __init__(self, uow: UnitOfWorkFactory, reader: StepModelReader) -> None:
        self._uow = uow
        self._reader = reader

    async def execute(self, run_id: str) -> Shape:
        async with self._uow() as uow:
            record = await uow.runs.get(run_id)
        if record is None:
            raise RunNotFound()
        return self._reader.read(record.inputs.step_text)


class StartDemoRun:
    def __init__(
        self,
        library: CaseLibrary,
        folders: CaseFolders,
        pipeline: RunPipeline,
        uow: UnitOfWorkFactory,
    ) -> None:
        self._library = library
        self._folders = folders
        self._pipeline = pipeline
        self._uow = uow

    def parts(self) -> tuple[str, ...]:
        return self._library.parts()

    async def execute(
        self,
        part: str,
        availability: dict[str, bool],
        mode: str = "auto",
        load: dict[str, float] | None = None,
    ) -> str:
        found = self._library.part_files(part)
        if found is None:
            raise DemoPartNotFound()
        inputs = await self._folders.part_inputs(part, found)
        async with self._uow() as uow:
            stored = await uow.parts.get(part)
        stored_part_id = stored.part_id if stored is not None and stored.source == "case" else None
        return await self._pipeline.execute(
            replace(
                inputs,
                availability=availability,
                load=load or {},
                mode=mode,
                stored_part_id=stored_part_id,
            )
        )


def _items(report: JsonObject, key: str) -> list[JsonObject]:
    value = report.get(key)
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def _assignments(report: JsonObject) -> dict[str, str]:
    result: dict[str, str] = {}
    for step in _items(report, "steps"):
        operation_id = str(step.get("operation_id"))
        if step.get("kind") == "transport":
            continue
        result[operation_id] = str(step.get("machine_id"))
    return result


def _blocked(report: JsonObject) -> tuple[str, ...]:
    return tuple(str(b.get("operation_id")) for b in _items(report, "blocked"))


def _count(report: JsonObject, key: str) -> int:
    value: JsonValue = report.get(key)
    return len(value) if isinstance(value, list) else 0


def _availability_changes(
    base: JsonObject, other: JsonObject
) -> tuple[tuple[str, bool, bool], ...]:
    def table(report: JsonObject) -> dict[str, bool]:
        value = report.get("availability")
        rows = value if isinstance(value, list) else []
        return {
            str(row[0]): bool(row[1]) for row in rows if isinstance(row, list) and len(row) >= 2
        }

    old, new = table(base), table(other)
    return tuple(
        (machine_id, old.get(machine_id, False), new[machine_id])
        for machine_id in new
        if old.get(machine_id) != new[machine_id]
    )
