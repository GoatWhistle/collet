import json
from collections.abc import Mapping, Sequence

from app.domain.errors import (
    InvalidCaseFile,
    LanguageModelUnavailable,
    MissingCaseFile,
    ModelFailure,
)
from app.domain.inference import Effort, JsonSchema, StructuredRequest, Tier
from app.usecase.dto import CaseFile
from app.usecase.interface import CaseFileReader, LanguageModel

PREVIEW_CHARS = 400
PART_ROLES = {
    "step": "STEP model of the part (ISO 10303-21)",
    "requirements": "A02 requirements table of the part elements (CSV)",
    "task": "A03 production task for the part (DOCX)",
    "readings": "A10_01 extra machine sensor readings (CSV), optional",
    "availability": "A10_03 machine availability change (CSV), optional",
}
PART_REQUIRED = ("step", "requirements", "task")
REFERENCE_ROLES = {
    "machines": "A05_01 machines (CSV)",
    "operations": "A05_02 operations (CSV)",
    "transitions": "A05_03 transitions (CSV)",
    "resources": "A06_01 tools, holders, fixtures and instruments (CSV)",
    "modes": "A06_02 cutting modes (CSV)",
    "norms": "A04 shop norms (DOCX or text)",
    "feature_rules": "rules that map feature types to operations (CSV or text)",
    "readings": "A08 machine sensor history (CSV)",
    "events": "A09 machine event log (CSV)",
}

SYSTEM = (
    "You sort the files of a CNC machining case. For every role give the name of the file "
    "that plays it, judging by the file name and the start of its content, or null when no "
    "file fits. One file plays at most one role. Use only names from the input."
)

ROLE_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["roles"],
    "properties": {
        "roles": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["role", "file"],
                "properties": {"role": {"type": "string"}, "file": {"type": ["string", "null"]}},
            },
        }
    },
}


class CaseFileRoles:
    def __init__(self, files: CaseFileReader, model: LanguageModel | None) -> None:
        self._files = files
        self._model = model
        self._cache: dict[str, dict[str, str]] = {}

    async def assign(
        self, found: Sequence[CaseFile], roles: Mapping[str, str], required: Sequence[str]
    ) -> dict[str, CaseFile]:
        if self._model is None:
            raise LanguageModelUnavailable()
        prompt = json.dumps(
            {
                "roles": dict(roles),
                "files": [{"name": f.name, "start": self._preview(f)} for f in found],
            },
            ensure_ascii=False,
        )
        if prompt not in self._cache:
            completion = await self._model.complete(
                StructuredRequest(
                    system=SYSTEM,
                    prompt=prompt,
                    schema=ROLE_SCHEMA,
                    tier=Tier.FAST,
                    effort=Effort.LOW,
                )
            )
            answers = completion.output.get("roles")
            if not isinstance(answers, list):
                raise ModelFailure("Language model failed: file roles are missing")
            self._cache[prompt] = {
                str(a["role"]): str(a["file"])
                for a in answers
                if isinstance(a, dict) and a.get("role") in roles and a.get("file")
            }
        by_name = {f.name: f for f in found}
        chosen = {
            role: by_name[name] for role, name in self._cache[prompt].items() if name in by_name
        }
        missing = [role for role in required if role not in chosen]
        if missing:
            raise MissingCaseFile(f"case files missing: {', '.join(missing)}")
        return chosen

    def _preview(self, file: CaseFile) -> str:
        try:
            text = self._files.document_text(file.data)
        except InvalidCaseFile:
            text = file.data[:PREVIEW_CHARS].decode("utf-8", errors="replace")
        return text[:PREVIEW_CHARS]
