from collections.abc import Sequence

from app.usecase.case_roles import (
    PART_REQUIRED,
    PART_ROLES,
    REFERENCE_ROLES,
    CaseFileRoles,
)
from app.usecase.dto import CaseFile, ReferenceFiles, RunInputs
from app.usecase.interface import CaseFileReader
from app.usecase.table_headers import TableHeaders


class CaseFolders:
    def __init__(self, roles: CaseFileRoles, headers: TableHeaders, files: CaseFileReader) -> None:
        self._roles = roles
        self._headers = headers
        self._files = files

    async def table(self, kind: str, data: bytes) -> bytes:
        return await self._headers.canonical(kind, data)

    async def availability(self, data: bytes) -> dict[str, bool]:
        return self._files.availability(await self.table("availability", data))

    async def part_inputs(self, source: str, found: Sequence[CaseFile]) -> RunInputs:
        files = await self._roles.assign(found, PART_ROLES, PART_REQUIRED)
        step = files["step"]
        readings = files.get("readings")
        availability = files.get("availability")
        return RunInputs(
            source=source,
            step_name=step.name,
            step_text=step.data.decode("utf-8", errors="replace"),
            requirements=await self.table("requirements", files["requirements"].data),
            task=files["task"].data,
            readings=await self.table("readings", readings.data) if readings else None,
            availability=await self.availability(availability.data) if availability else {},
        )

    async def reference(self, found: Sequence[CaseFile]) -> ReferenceFiles:
        files = await self._roles.assign(found, REFERENCE_ROLES, tuple(REFERENCE_ROLES))
        return ReferenceFiles(
            machines=await self.table("machines", files["machines"].data),
            operations=await self.table("operations", files["operations"].data),
            transitions=await self.table("transitions", files["transitions"].data),
            resources=await self.table("resources", files["resources"].data),
            modes=await self.table("modes", files["modes"].data),
            norms=files["norms"].data,
            feature_rules=files["feature_rules"].data,
            readings=await self.table("readings", files["readings"].data),
            events=await self.table("events", files["events"].data),
        )
