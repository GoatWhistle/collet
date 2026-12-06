import csv
import json
import time
from dataclasses import replace
from pathlib import Path

from app.adapter.casefiles.reader import CaseFiles
from app.adapter.step.occt_reader import OcctStepReader
from app.domain.part import Element, Measure, Strategy, group_elements
from app.domain.recognition import match_element

DECK = Path(__file__).resolve().parent.parent
REPO = DECK.parent
SOURCE = "presentation/src/data/w3.json"
NP01 = REPO / "data" / "parts" / "np-01"
REFERENCE = REPO / "data" / "reference"
RULES = REPO / "data" / "knowledge" / "feature_rules.csv"

MEASURES = {
    "обозначение базы": Measure.DESIGNATION,
    "габарит_x": Measure.SIZE_X,
    "габарит_y": Measure.SIZE_Y,
    "толщина_z": Measure.SIZE_Z,
    "диаметр": Measure.DIAMETER,
    "x_оси": Measure.AXIS_X,
    "y_оси": Measure.AXIS_Y,
    "ширина_x": Measure.WIDTH_X,
    "длина_y": Measure.LENGTH_Y,
    "глубина_от_верха": Measure.DEPTH_FROM_TOP,
    "x_центра": Measure.CENTER_X,
    "y_центра": Measure.CENTER_Y,
    "ширина_от_торца_xmax": Measure.WIDTH_FROM_XMAX,
    "радиус_скруглений": Measure.CORNER_RADIUS,
    "ra_макс": Measure.ROUGHNESS,
    "плоскостность_макс": Measure.FORM,
}

STRATEGIES = (
    ("базов", Strategy.BASE),
    ("габарит", Strategy.ENVELOPE),
    ("отверст", Strategy.HOLE),
    ("карман", Strategy.POCKET),
    ("уступ", Strategy.STEP),
)


def find(folder: Path, suffix: str) -> Path:
    for path in sorted(folder.iterdir()):
        if path.name.endswith(suffix):
            return path
    raise SystemExit(f"w3 data: no *{suffix} in {folder.relative_to(REPO)}")


def with_measures(element: Element) -> Element:
    rows = []
    for row in element.requirements:
        measure = MEASURES.get(row.parameter.strip().lower(), Measure.OTHER)
        upper = row.parameter.lower().endswith("_макс")
        rows.append(replace(row, measure=measure, upper_limit=upper))
    return replace(element, requirements=tuple(rows))


def strategy_of(element: Element) -> Strategy:
    kind = element.feature_type.lower()
    return next((s for key, s in STRATEGIES if key in kind), Strategy.ABSENT)


def face_box(shape, face_id: str) -> dict[str, list[float]] | None:
    for face in (*shape.planes, *shape.cylinders):
        if face.face_id == face_id:
            return {"low": list(face.box.low), "high": list(face.box.high)}
    return None


def elements_data(shape, elements: tuple[Element, ...]) -> list[dict[str, object]]:
    rows = []
    for element in elements:
        measured_element = with_measures(element)
        strategy = strategy_of(element)
        match = match_element(measured_element, shape, strategy, (), "")
        rows.append(
            {
                "element_id": element.element_id,
                "feature_type": element.feature_type,
                "rows": [r.requirement_id for r in element.requirements],
                "limits": [
                    {
                        "requirement_id": r.requirement_id,
                        "measure": str(r.measure),
                        "nominal": r.nominal,
                        "low": None if r.lower_deviation is None else round(r.nominal + r.lower_deviation, 4),
                        "high": None if r.upper_deviation is None else round(r.nominal + r.upper_deviation, 4),
                    }
                    for r in measured_element.requirements
                ],
                "strategy": str(strategy),
                "status": str(match.status),
                "face_ids": list(match.face_ids),
                "measured": [[name, value] for name, value in match.measured],
                "evidence": match.evidence,
            }
        )
    return rows


def faces_data(shape) -> list[dict[str, object]]:
    faces = []
    for plane in shape.planes:
        faces.append(
            {
                "id": plane.face_id,
                "type": "plane",
                "axis": plane.orientation.value,
                "level": plane.level,
                "box": {"low": list(plane.box.low), "high": list(plane.box.high)},
            }
        )
    for cylinder in shape.cylinders:
        faces.append(
            {
                "id": cylinder.face_id,
                "type": "cylinder",
                "diameter": cylinder.diameter,
                "axis_point": list(cylinder.axis_point[:2]),
                "box": {"low": list(cylinder.box.low), "high": list(cylinder.box.high)},
            }
        )
    return faces


def operations_data(files: CaseFiles) -> list[dict[str, object]]:
    operations = files.operations(find(REFERENCE, "A05_02_Операции.csv").read_bytes())
    return [
        {
            "operation_id": o.operation_id,
            "name": o.name,
            "method": o.method,
            "transitions": list(o.transition_ids),
            "note": o.note,
        }
        for o in operations
    ]


def rules_data() -> list[dict[str, str]]:
    with RULES.open(encoding="utf-8") as handle:
        return [
            {
                "rule_id": row["rule_id"],
                "feature_type": row["feature_type"],
                "precision_only": row["precision_only"],
                "operation_ids": row["operation_ids"].split("|"),
            }
            for row in csv.DictReader(handle)
        ]


def main() -> None:
    files = CaseFiles()
    shape = OcctStepReader().read(find(NP01, ".step").read_text(encoding="utf-8", errors="replace"))
    requirements = files.requirements(find(NP01, "_Требования.csv").read_bytes())
    elements = group_elements(requirements)
    matched = elements_data(shape, elements)
    data = {
        "meta": {
            "captured_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
            "method": "tools/w3_data.py reads NP-01 with the branch OpenCascade reader and A02 reader, sets the strategy from the A02 feature type and the row measures from the parameter name, then runs the code re-measure match_element with no face hint; no language model answer is used",
        },
        "box": {"low": list(shape.box.low), "high": list(shape.box.high)},
        "faces": faces_data(shape),
        "elements": matched,
        "operations": operations_data(files),
        "rules": rules_data(),
    }
    out = DECK / "src" / "data" / "w3.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (DECK / "src" / "core" / "js" / "w3-data.js").write_text(
        f"window.deckW3 = {json.dumps(data, ensure_ascii=False)}\n", encoding="utf-8"
    )
    passed = sum(1 for e in matched if e["status"] == "matched")
    numbers = {
        "w3_np01_matched": {
            "value": passed,
            "source": SOURCE,
            "note": "NP-01 elements whose faces the code re-measure accepts against A02 limits",
        },
    }
    (DECK / "src" / "data" / "numbers.w3.json").write_text(
        json.dumps(numbers, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for row in matched:
        print(row["element_id"], row["strategy"], row["status"], row["face_ids"], row["evidence"])


if __name__ == "__main__":
    main()
