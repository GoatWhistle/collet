from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from pathlib import PurePath

from app.domain.errors import (
    InvalidCaseFile,
    InvalidStepModel,
    PartNotFound,
    ReferenceNotSeeded,
    TaskNotFound,
    TaskRequired,
    UnknownMachine,
)
from app.domain.geometry import Shape
from app.domain.part import PartTask, group_elements
from app.usecase.case_folders import CaseFolders
from app.usecase.dto import NewPart, PartFiles, PartSummary, RunInputs
from app.usecase.interface import (
    CaseFileReader,
    Clock,
    IdFactory,
    StepModelReader,
    UnitOfWorkFactory,
)
from app.usecase.pipeline import RunPipeline
from app.usecase.task_reader import TaskReader

CASE = "case"
UPLOAD = "upload"


@dataclass(frozen=True, slots=True, kw_only=True)
class PartUpload:
    step_name: str
    step_text: str
    requirements: bytes
    task: bytes | None
    designation: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class CasePart:
    part_id: str
    upload: PartUpload


class PartLibrary:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        step_reader: StepModelReader,
        files: CaseFileReader,
        tasks: TaskReader,
        folders: CaseFolders,
        clock: Clock,
        ids: IdFactory,
    ) -> None:
        self._uow = uow
        self._step_reader = step_reader
        self._files = files
        self._tasks = tasks
        self._folders = folders
        self._clock = clock
        self._ids = ids

    async def summaries(self) -> list[PartSummary]:
        async with self._uow() as uow:
            return await uow.parts.summaries()

    async def get(self, part_id: str) -> PartSummary:
        async with self._uow() as uow:
            part = await uow.parts.get(part_id)
        if part is None:
            raise PartNotFound()
        return part

    async def geometry(self, part_id: str) -> Shape:
        async with self._uow() as uow:
            files = await uow.parts.files(part_id)
        if files is None:
            raise PartNotFound()
        return self._step_reader.read(files.step_text)

    async def task(self, part_id: str) -> PartTask:
        async with self._uow() as uow:
            files = await uow.parts.files(part_id)
        if files is None:
            raise PartNotFound()
        if files.task is None:
            raise TaskNotFound()
        return await self._tasks.read(files.task)

    async def upload(self, upload: PartUpload) -> PartSummary:
        part = await self._prepare(self._ids(), UPLOAD, upload)
        async with self._uow() as uow:
            if not await uow.parts.add(part):
                raise InvalidCaseFile("part id collision, retry the upload")
            await uow.commit()
        return await self.get(part.files.part_id)

    async def replace_case_parts(self, parts: Sequence[CasePart]) -> int:
        prepared = [await self._prepare(p.part_id, CASE, p.upload) for p in parts]
        async with self._uow() as uow:
            await uow.parts.replace_case_parts(prepared)
            await uow.commit()
        return len(prepared)

    async def delete(self, part_id: str) -> None:
        async with self._uow() as uow:
            if not await uow.parts.delete(part_id):
                raise PartNotFound()
            await uow.commit()

    async def _prepare(self, part_id: str, source: str, upload: PartUpload) -> NewPart:
        try:
            shape = self._step_reader.read(upload.step_text)
        except InvalidStepModel as exc:
            raise InvalidCaseFile(exc.message) from exc
        requirements = self._files.requirements(
            await self._folders.table("requirements", upload.requirements)
        )
        task = await self._tasks.read(upload.task) if upload.task is not None else None
        low, high = shape.box.low, shape.box.high
        designation = (upload.designation or "").strip() or PurePath(upload.step_name).stem
        return NewPart(
            files=PartFiles(
                part_id=part_id,
                source=source,
                step_name=upload.step_name,
                step_text=upload.step_text,
                requirements=upload.requirements,
                task=upload.task,
            ),
            designation=designation,
            name=task.name if task else None,
            material=task.material if task else None,
            created_at=self._clock(),
            size_mm=(
                round(high[0] - low[0], 3),
                round(high[1] - low[1], 3),
                round(high[2] - low[2], 3),
            ),
            element_count=len(group_elements(requirements)),
        )


class StartPartRun:
    def __init__(self, uow: UnitOfWorkFactory, pipeline: RunPipeline) -> None:
        self._uow = uow
        self._pipeline = pipeline

    async def execute(
        self,
        part_id: str,
        task: bytes | None,
        machine_ids: Sequence[str] | None,
        mode: str,
        load: Mapping[str, float] | None = None,
    ) -> str:
        async with self._uow() as uow:
            files = await uow.parts.files(part_id)
            catalog = await uow.reference.catalog()
        if files is None:
            raise PartNotFound()
        chosen_task = task if task is not None else files.task
        if chosen_task is None:
            raise TaskRequired()
        if catalog is None:
            raise ReferenceNotSeeded()
        availability: dict[str, bool] = {}
        if machine_ids is not None:
            known = {m.machine_id for m in catalog.machines}
            unknown = sorted(set(machine_ids) - known)
            if unknown:
                raise UnknownMachine(f"Machine not found: {', '.join(unknown)}")
            availability = {m.machine_id: m.machine_id in machine_ids for m in catalog.machines}
        loads = dict(load or {})
        missing = sorted(set(loads) - {m.machine_id for m in catalog.machines})
        if missing:
            raise UnknownMachine(f"Machine not found: {', '.join(missing)}")
        inputs = RunInputs(
            source=files.part_id,
            step_name=files.step_name,
            step_text=files.step_text,
            requirements=files.requirements,
            task=chosen_task,
            readings=None,
            availability=availability,
            load=loads,
            mode=mode,
            stored_part_id=files.part_id,
        )
        return await self._pipeline.execute(inputs)
