import argparse
import asyncio
import os
import sys
from dataclasses import replace
from pathlib import Path

from app.adapter.casefiles.library import folder_files
from app.domain.errors import DomainError
from app.main import Services, build_services
from app.settings import load_settings
from app.usecase.dto import JsonObject


def _pending(report: JsonObject) -> list[JsonObject]:
    value = report.get("decisions")
    rows = value if isinstance(value, list) else []
    return [d for d in rows if isinstance(d, dict) and d.get("chosen") is None]


async def _ask(services: Services, run_id: str) -> JsonObject:
    report = await services.runs.report(run_id)
    while pending := _pending(report):
        decision = pending[0]
        options = decision.get("options")
        choices = [o for o in options if isinstance(o, dict)] if isinstance(options, list) else []
        print(f"\n? {decision.get('question')}")
        for index, option in enumerate(choices, start=1):
            mark = " (рекомендуется)" if option.get("recommended") else ""
            print(f"  {index}. {option.get('label')}{mark}")
        answer = input("выбор [1]: ").strip() or "1"
        if not answer.isdigit() or not 1 <= int(answer) <= len(choices):
            print("введите номер варианта")
            continue
        turn = await services.dialog.answer(
            run_id, str(decision.get("decision_id")), str(choices[int(answer) - 1].get("option_id"))
        )
        print(turn.messages[-1].body)
        report = await services.runs.report(run_id)
    return report


async def run(folder: Path, availability: Path | None, out: Path, interactive: bool) -> None:
    services = await build_services(load_settings(os.environ))
    try:
        inputs = await services.folders.part_inputs(folder.name, folder_files(folder))
        if availability is not None:
            inputs = replace(
                inputs, availability=await services.folders.availability(availability.read_bytes())
            )
        inputs = replace(inputs, mode="interactive" if interactive else "auto")
        run_id = await services.pipeline.execute(inputs)
        report = await _ask(services, run_id)
        target = out / run_id
        target.mkdir(parents=True, exist_ok=True)
        for info in await services.runs.documents(run_id):
            document = await services.runs.document(run_id, info.kind)
            (target / document.filename).write_bytes(document.content)
        print(f"run {run_id}: documents in {target}")
        overrides = inputs.availability
        if overrides:
            print(
                "availability: "
                + ", ".join(f"{k}={'yes' if v else 'no'}" for k, v in overrides.items())
            )
        steps = report.get("steps")
        for step in steps if isinstance(steps, list) else []:
            if isinstance(step, dict):
                print(
                    f"  {step['number']} {step['operation_id']} {step['name']} -> {step['machine_id']}"
                )
        blocked = report.get("blocked")
        for item in blocked if isinstance(blocked, list) else []:
            if isinstance(item, dict):
                print(f"  blocked {item['operation_id']}: {item['reason']}")
        questions = report.get("questions")
        print(f"questions to the engineer: {len(questions) if isinstance(questions, list) else 0}")
    finally:
        await services.aclose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Plan a machining route for a part folder")
    commands = parser.add_subparsers(dest="command", required=True)
    plan = commands.add_parser("run", help="run the agent pipeline on a folder of case files")
    plan.add_argument("--input", type=Path, required=True)
    plan.add_argument("--availability", type=Path)
    plan.add_argument("--out", type=Path, default=Path("out"))
    plan.add_argument(
        "--interactive", action="store_true", help="ask the engineer when the planner doubts"
    )
    args = parser.parse_args()
    if not args.input.is_dir():
        sys.exit(f"input folder not found: {args.input}")
    try:
        asyncio.run(run(args.input, args.availability, args.out, args.interactive))
    except DomainError as error:
        sys.exit(f"run failed: {error.code}: {error.message}")


if __name__ == "__main__":
    main()
