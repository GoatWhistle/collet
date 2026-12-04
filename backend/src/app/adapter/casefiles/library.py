import re
from pathlib import Path

from app.domain.errors import MissingCaseFile
from app.usecase.dto import ReferenceFiles, RunInputs

PART_PATTERNS = {
    "step": r"\.(step|stp)$",
    "requirements": r"требован.*\.csv$|requirements.*\.csv$",
    "task": r"задани.*\.docx$|task.*\.docx$",
    "readings": r"(a10_01|показани).*\.csv$",
    "availability": r"(a10_03|доступност|availability).*\.csv$",
}
REFERENCE_PATTERNS = {
    "machines": r"a05_01.*\.csv$",
    "operations": r"a05_02.*\.csv$",
    "transitions": r"a05_03.*\.csv$",
    "resources": r"a06_01.*\.csv$",
    "modes": r"a06_02.*\.csv$",
    "norms": r"a04.*\.docx$",
    "readings": r"a08.*\.csv$",
    "events": r"a09.*\.csv$",
}


def find(folder: Path, pattern: str) -> Path | None:
    matches = sorted(
        p for p in folder.rglob("*") if p.is_file() and re.search(pattern, p.name.lower())
    )
    return matches[0] if matches else None


def read_part_folder(folder: Path, availability: dict[str, bool] | None = None) -> RunInputs:
    found = {key: find(folder, pattern) for key, pattern in PART_PATTERNS.items()}
    for key in ("step", "requirements", "task"):
        if found[key] is None:
            raise MissingCaseFile(f"{folder}: no {key} file")
    step, requirements, task = found["step"], found["requirements"], found["task"]
    assert step is not None and requirements is not None and task is not None
    readings = found["readings"]
    return RunInputs(
        source=folder.name,
        step_name=step.name,
        step_text=step.read_text(encoding="utf-8", errors="replace"),
        requirements=requirements.read_bytes(),
        task=task.read_bytes(),
        readings=readings.read_bytes() if readings else None,
        availability=availability or {},
    )


def read_reference_folder(reference: Path, knowledge: Path) -> ReferenceFiles:
    found = {key: find(reference, pattern) for key, pattern in REFERENCE_PATTERNS.items()}
    missing = [key for key, path in found.items() if path is None]
    rules = knowledge / "feature_rules.csv"
    if missing or not rules.is_file():
        raise MissingCaseFile(f"reference files missing: {', '.join(missing) or rules.name}")

    def data(key: str) -> bytes:
        path = found[key]
        assert path is not None
        return path.read_bytes()

    return ReferenceFiles(
        machines=data("machines"),
        operations=data("operations"),
        transitions=data("transitions"),
        resources=data("resources"),
        modes=data("modes"),
        norms=data("norms"),
        feature_rules=rules.read_bytes(),
        readings=data("readings"),
        events=data("events"),
    )


class FolderCaseLibrary:
    def __init__(self, data_dir: str) -> None:
        self._parts = Path(data_dir) / "parts"

    def parts(self) -> tuple[str, ...]:
        if not self._parts.is_dir():
            return ()
        return tuple(sorted(p.name for p in self._parts.iterdir() if p.is_dir()))

    def part_inputs(self, part: str) -> RunInputs | None:
        if part not in self.parts():
            return None
        return read_part_folder(self._parts / part)
