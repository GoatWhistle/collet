import argparse
from pathlib import Path

from benchs.parts.catalog import PARTS
from benchs.parts.geometry import build_solid, write_step
from benchs.parts.requirements import write_requirements
from benchs.parts.task import write_task


def main() -> None:
    parser = argparse.ArgumentParser(description="Write demo parts: STEP, A02 and A03")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    for spec in PARTS:
        folder = args.out / spec.part_id.lower()
        folder.mkdir(parents=True, exist_ok=True)
        write_step(build_solid(spec), folder / f"{spec.part_id}.step")
        rows = write_requirements(spec, folder / f"{spec.part_id}_Требования.csv")
        write_task(spec, folder / f"{spec.part_id}_Задание.docx")
        print(f"{spec.part_id}: {rows} requirements -> {folder}")


main()
