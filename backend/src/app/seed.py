import argparse
import asyncio
import os
import sys
from pathlib import Path

from app.adapter.casefiles.library import FolderCaseLibrary, read_reference_folder
from app.domain.errors import DomainError, ForecastNotTrained
from app.domain.forecast import FEATURE_NAMES
from app.main import build_services
from app.settings import load_settings
from app.usecase.parts import CasePart, PartUpload


def case_parts(library: FolderCaseLibrary) -> list[CasePart]:
    result: list[CasePart] = []
    for part_id in library.parts():
        inputs = library.part_inputs(part_id)
        if inputs is None:
            continue
        upload = PartUpload(
            step_name=inputs.step_name,
            step_text=inputs.step_text,
            requirements=inputs.requirements,
            task=inputs.task,
        )
        result.append(CasePart(part_id=part_id, upload=upload))
    return result


async def seed(source: Path) -> None:
    services = await build_services(load_settings(os.environ))
    try:
        files = read_reference_folder(source / "reference", source / "knowledge")
        result = await services.seed.execute(files)
        print(
            f"reference: {result.machines} machines, {result.operations} operations, "
            f"{result.transitions} transitions, {result.resources} resources, "
            f"{result.modes} modes, {result.norms} norms, {result.rules} rules; "
            f"history: {result.readings} readings, {result.events} events"
        )
        parts = case_parts(FolderCaseLibrary(str(source)))
        if parts:
            print(f"parts: {await services.parts.replace_case_parts(parts)} case parts")
        try:
            model = await services.forecast.latest()
            if model.model.feature_names != FEATURE_NAMES:
                model = await services.train.execute()
        except ForecastNotTrained:
            model = await services.train.execute()
        print(
            f"forecast model {model.version}: {model.metrics.metric_name}="
            f"{model.metrics.metric_value} on {model.metrics.test_size} test windows"
        )
    finally:
        await services.aclose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Load case reference data into Postgres")
    parser.add_argument("--source", type=Path, default=Path(load_settings(os.environ).data_dir))
    args = parser.parse_args()
    try:
        asyncio.run(seed(args.source))
    except DomainError as error:
        sys.exit(f"seed failed: {error.message}")


if __name__ == "__main__":
    main()
