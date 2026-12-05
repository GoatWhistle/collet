from pathlib import Path

from app.usecase.dto import CaseFile


def folder_files(*folders: Path) -> tuple[CaseFile, ...]:
    return tuple(
        CaseFile(name=str(path.relative_to(folder.parent)), data=path.read_bytes())
        for folder in folders
        if folder.is_dir()
        for path in sorted(folder.rglob("*"))
        if path.is_file()
    )


class FolderCaseLibrary:
    def __init__(self, data_dir: str) -> None:
        self._root = Path(data_dir)
        self._parts = self._root / "parts"

    def parts(self) -> tuple[str, ...]:
        if not self._parts.is_dir():
            return ()
        return tuple(sorted(p.name for p in self._parts.iterdir() if p.is_dir()))

    def part_files(self, part: str) -> tuple[CaseFile, ...] | None:
        if part not in self.parts():
            return None
        return folder_files(self._parts / part)

    def reference_files(self) -> tuple[CaseFile, ...]:
        return folder_files(self._root / "reference", self._root / "knowledge")
