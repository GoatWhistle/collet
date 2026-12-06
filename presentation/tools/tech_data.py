import json
import subprocess
import sys
import time
from dataclasses import asdict, replace
from pathlib import Path

from app.adapter.casefiles.reader import CaseFiles
from app.adapter.step.occt_reader import OcctStepReader
from app.domain.blends import surface_blend
from app.domain.geometry import Shape
from app.domain.part import Element, Measure, Strategy, group_elements
from app.domain.machining import Geometry, choose_mode
from app.domain.policy import Stage, TransitionTraits
from app.domain.precedence import Precedence, PrecedenceKind, order_needs, violations
from app.domain.route import OperationNeed
from app.domain.recognition import match_element
from app.usecase.matching_prompt import MATCHING_SCHEMA, SYSTEM, matching_prompt

DECK = Path(__file__).resolve().parent.parent
REPO = DECK.parent
SOURCE = "presentation/src/data/tech.json"
PARTS = {
    "NP-01": REPO / "data" / "parts" / "np-01",
    "NP-02": REPO / "data" / "parts" / "np-02",
    "NP-03": REPO / "data" / "parts" / "np-03",
    "NP-04": REPO / "data" / "parts" / "np-04",
    "NP-K": REPO / "data" / "defense" / "np-k" / "initial",
    "FZ-LPLATE": REPO / "backend" / "tests" / "api" / "parts" / "fz-lplate",
}


def find(folder: Path, suffix: str) -> Path:
    for path in sorted(folder.iterdir()):
        if path.name.endswith(suffix):
            return path
    raise SystemExit(f"tech data: no *{suffix} in {folder.relative_to(REPO)}")


def kinds(shape: Shape) -> dict[str, int]:
    counts = {"plane": len(shape.planes), "cylinder": len(shape.cylinders)}
    for surface in shape.surfaces:
        counts[surface.kind] = counts.get(surface.kind, 0) + 1
    return counts


def hole_face(shape: Shape, element: Element) -> str | None:
    x, y, _ = element.anchor
    best = None
    for cylinder in shape.cylinders:
        if x is None or y is None:
            continue
        distance = abs(cylinder.axis_point[0] - x) + abs(cylinder.axis_point[1] - y)
        if abs(cylinder.axis[2]) > 0.99 and (best is None or distance < best[0]):
            best = (distance, cylinder.face_id)
    return best[1] if best and best[0] < 0.5 else None


def with_measures(element: Element) -> Element:
    rows = []
    for row in element.requirements:
        text = f"{row.parameter} {row.locator}".lower()
        if "диаметр" in text or "⌀" in text or "ø" in text:
            measure = Measure.DIAMETER
        elif "x" in text and "оси" in text:
            measure = Measure.AXIS_X
        elif "y" in text and "оси" in text:
            measure = Measure.AXIS_Y
        elif "шероховат" in text:
            measure = Measure.ROUGHNESS
        else:
            measure = Measure.OTHER
        rows.append(replace(row, measure=measure))
    return replace(element, requirements=tuple(rows))


def face_json(shape: Shape, face_id: str) -> dict[str, object] | None:
    prompt = json.loads(matching_prompt((), shape))
    return next((f for f in prompt["faces"] if f["id"] == face_id), None)


def part_data(name: str, folder: Path, files: CaseFiles, reader: OcctStepReader) -> dict[str, object]:
    step = find(folder, ".step")
    csv = find(folder, "_Требования.csv")
    started = time.perf_counter()
    shape = reader.read(step.read_text(encoding="utf-8", errors="replace"))
    read_ms = round((time.perf_counter() - started) * 1000)
    requirements = files.requirements(csv.read_bytes())
    elements = group_elements(requirements)
    prompt = matching_prompt(elements, shape)
    neighbors = [len(f.neighbors) for f in (*shape.planes, *shape.cylinders, *shape.surfaces)]
    holes = []
    for element in elements:
        face = hole_face(shape, element) if element.element_id.startswith("H") else None
        if face is None:
            continue
        measured = match_element(with_measures(element), shape, Strategy.HOLE, (face,), "")
        holes.append(
            {
                "element_id": element.element_id,
                "face_id": face,
                "status": str(measured.status),
                "measured": dict(measured.measured),
                "evidence": measured.evidence,
                "depth_mm": measured.depth_mm,
            }
        )
    hole_matches = tuple(
        match_element(with_measures(e), shape, Strategy.HOLE, (f,), "")
        for e in elements
        if e.element_id.startswith("H") and (f := hole_face(shape, e))
    )
    blends = [
        {"face_id": s.face_id, "kind": s.kind, **asdict(surface_blend(s, shape, hole_matches))}
        for s in shape.surfaces
    ]
    return {
        "part": name,
        "step_file": step.name,
        "csv_file": csv.name,
        "step_bytes": step.stat().st_size,
        "entities": shape.entity_count,
        "read_ms": read_ms,
        "faces": sum(kinds(shape).values()),
        "kinds": kinds(shape),
        "neighbors_avg": round(sum(neighbors) / len(neighbors), 2),
        "outlines": len(shape.outlines),
        "box": {"low": shape.box.low, "high": shape.box.high},
        "rows": len(requirements),
        "elements": [
            {"element_id": e.element_id, "feature_type": e.feature_type, "rows": len(e.requirements)}
            for e in elements
        ],
        "prompt_chars": len(prompt),
        "holes": holes,
        "blends": blends,
    }


NEEDS = (
    ("OP10", ("A",), ("FR01",)),
    ("OP20", ("B", "C", "E01"), ("FR02",)),
    ("OP25", ("S01",), ("FR04",)),
    ("OP30", ("P01",), ("FR03",)),
    ("OP40", ("H01", "H02", "H03"), ("FR05",)),
    ("OP50", ("H04",), ("FR06",)),
    ("OP60", ("H04",), ("FR06",)),
    ("OP75", (), ()),
    ("OP80", (), ()),
)
EDGES = (
    ("OP10", "OP20", "order", "FR01, N06: базы получают первыми", True),
    ("OP10", "OP25", "order", "FR01, N06: базы получают первыми", True),
    ("OP10", "OP30", "order", "FR01, N06: базы получают первыми", True),
    ("OP10", "OP40", "order", "FR01, N06: базы получают первыми", True),
    ("OP10", "OP50", "order", "FR01, N06: базы получают первыми", True),
    ("OP20", "OP25", "order", "FR02: контур даёт базы B и C", True),
    ("OP20", "OP30", "order", "FR02: контур даёт базы B и C", True),
    ("OP20", "OP40", "order", "FR02: контур даёт базы B и C", True),
    ("OP20", "OP50", "order", "FR02: контур даёт базы B и C", True),
    ("OP50", "OP60", "requires", "A05_02 OP60: после OP50", False),
    ("OP25", "OP75", "order", "A05_02 OP75: заусенцы после обработки", False),
    ("OP30", "OP75", "order", "A05_02 OP75: заусенцы после обработки", False),
    ("OP40", "OP75", "order", "A05_02 OP75: заусенцы после обработки", False),
    ("OP60", "OP75", "order", "A05_02 OP75: заусенцы после обработки", False),
    ("OP75", "OP80", "order", "A05_02 OP80, N04: контроль последним", False),
)


class LexicalRank:
    def rank(self, operation_id: str) -> tuple[int, str]:
        return 0, operation_id


def kahn_trace(nodes: list[str], edges: list[tuple[str, str]]) -> list[dict[str, object]]:
    incoming = {n: {b for b, a in edges if a == n} for n in nodes}
    outgoing = {n: sorted({a for b, a in edges if b == n}) for n in nodes}
    ready = sorted(n for n in nodes if not incoming[n])
    steps = []
    while ready:
        current = ready.pop(0)
        released = []
        for after in outgoing[current]:
            incoming[after].discard(current)
            if not incoming[after]:
                released.append(after)
        ready = sorted(ready + released)
        steps.append(
            {
                "take": current,
                "released": released,
                "ready": list(ready),
                "indegree": {n: len(incoming[n]) for n in nodes},
            }
        )
    return steps


def graph_data() -> dict[str, object]:
    needs = tuple(
        OperationNeed(operation_id=o, element_ids=e, rule_ids=r, reason="") for o, e, r in NEEDS
    )
    edges = tuple(
        Precedence(before=b, after=a, kind=PrecedenceKind(k), source=src, datum=d)
        for b, a, k, src, d in EDGES
    )
    ordering = order_needs(needs, edges, LexicalRank())
    sequence = [n.operation_id for n in ordering.needs]
    nodes = [o for o, _, _ in NEEDS]
    trace = kahn_trace(nodes, [(b, a) for b, a, *_ in EDGES])
    assert [s["take"] for s in trace] == sequence
    looped = edges + (
        Precedence(before="OP60", after="OP50", kind=PrecedenceKind.ORDER, source="engineer"),
    )
    cyclic = order_needs(needs, looped, LexicalRank())
    bad = violations(sequence, looped)
    return {
        "nodes": [
            {"operation_id": o, "elements": list(e), "rules": list(r)} for o, e, r in NEEDS
        ],
        "edges": [
            {"before": b, "after": a, "kind": k, "source": src, "datum": d}
            for b, a, k, src, d in EDGES
        ],
        "indegree": {n: sum(1 for _, a, *_ in EDGES if a == n) for n in nodes},
        "sequence": sequence,
        "trace": trace,
        "cycle_example": {
            "added": {"before": "OP60", "after": "OP50", "source": "engineer"},
            "cycle": list(cyclic.cycle),
            "violations": [f"{e.before}->{e.after}" for e in bad],
        },
    }

STAGES = {"P30A": Stage.ROUGH, "P30B": Stage.FINISH, "P60A": Stage.FINISH, "P50A": Stage.SINGLE}


class DefaultPolicy:
    finish_allowance_mm = None

    def traits(self, transition_id: str) -> TransitionTraits:
        return TransitionTraits(
            transition_id=transition_id,
            stage=STAGES.get(transition_id, Stage.SINGLE),
            resetup=False,
            pre_ream=transition_id == "P50A",
        )


def tooling_data(files: CaseFiles) -> dict[str, object]:
    ref = REPO / "data" / "reference"
    machines = files.machines(find(ref, "A05_01_Оборудование.csv").read_bytes())
    transitions = files.transitions(find(ref, "A05_03_Переходы.csv").read_bytes())
    resources = {r.resource_id: r for r in files.resources(find(ref, "A06_01_Оснастка.csv").read_bytes())}
    modes = {m.cutting_mode_id: m for m in files.modes(find(ref, "A06_02_Режимы.csv").read_bytes())}
    material = "EN AW-6082 T6"
    picked = ("P10A", "P20A", "P30B", "P40A", "P50A", "P60A")
    rows = []
    for transition in transitions:
        if transition.transition_id not in picked:
            continue
        tool = resources.get(transition.tool_id) if transition.tool_id else None
        mode_ref = modes.get(transition.cutting_mode_id) if transition.cutting_mode_id else None
        per_machine = []
        for machine in machines:
            if not machine.machine_id.startswith("M"):
                continue
            entry: dict[str, object] = {"machine_id": machine.machine_id}
            if tool is not None and tool.machine_ids and machine.machine_id not in tool.machine_ids:
                entry["status"] = f"tool_{tool.resource_id}_not_for_{machine.machine_id}"
            elif transition.operation_id not in machine.operation_ids:
                entry["status"] = "operation_not_on_machine"
            elif mode_ref is None:
                entry["status"] = "no_mode"
            else:
                chosen = choose_mode(
                    mode_ref,
                    machine,
                    material,
                    Geometry(stock_mm=2.0, depth_mm=None, diameter_mm=None, corner_radius_mm=None),
                    transition,
                    DefaultPolicy(),
                )
                if isinstance(chosen, str):
                    entry["status"] = chosen
                else:
                    entry.update(
                        status="ok",
                        rpm=chosen.rpm,
                        feed=chosen.feed,
                        rpm_range=chosen.rpm_range,
                        feed_range=chosen.feed_range,
                        limited_by_machine=chosen.limited_by_machine,
                    )
            per_machine.append(entry)
        rows.append(
            {
                "transition_id": transition.transition_id,
                "operation_id": transition.operation_id,
                "action": transition.action,
                "tool": None
                if tool is None
                else {
                    "resource_id": tool.resource_id,
                    "description": tool.description,
                    "diameter_mm": tool.diameter_mm,
                    "machine_ids": list(tool.machine_ids),
                },
                "mode_id": transition.cutting_mode_id,
                "machines": per_machine,
            }
        )
    return {
        "material": material,
        "machines": [
            {
                "machine_id": m.machine_id,
                "equipment_type": m.equipment_type,
                "tool_slots": m.tool_slots,
                "max_spindle_rpm": m.max_spindle_rpm,
                "max_feed_mm_min": m.max_feed_mm_min,
                "operation_ids": list(m.operation_ids),
                "capacity_mm": list(m.capacity_mm),
            }
            for m in machines
        ],
        "transitions": rows,
    }


def main() -> None:
    files = CaseFiles()
    reader = OcctStepReader()
    parts = [part_data(name, folder, files, reader) for name, folder in PARTS.items()]
    np01 = PARTS["NP-01"]
    shape = reader.read(find(np01, ".step").read_text(encoding="utf-8", errors="replace"))
    requirements = files.requirements(find(np01, "_Требования.csv").read_bytes())
    elements = group_elements(requirements)
    h04 = next(e for e in elements if e.element_id == "H04")
    h04_face = hole_face(shape, h04)
    prompt = json.loads(matching_prompt(elements, shape))
    face_graph = [
        {
            "id": f["id"],
            "type": f["type"],
            "neighbors": list(f["neighbors"]),
            "center": [round((f["box"]["low"][i] + f["box"]["high"][i]) / 2, 2) for i in range(3)],
            "diameter": f.get("diameter"),
            "normal": f.get("normal"),
        }
        for f in prompt["faces"]
    ]
    example = {
        "part_box": prompt["part_box"],
        "element": next(e for e in prompt["elements"] if e["element_id"] == "H04"),
        "face": face_json(shape, h04_face) if h04_face else None,
        "faces_in_prompt": len(prompt["faces"]),
    }
    a02_rows = [
        {
            "requirement_id": r.requirement_id,
            "element_id": r.element_id,
            "feature_type": r.feature_type,
            "locator": r.locator,
            "x": r.x_mm,
            "y": r.y_mm,
            "z": r.z_mm,
            "parameter": r.parameter,
            "nominal": r.nominal,
            "lower": r.lower_deviation,
            "upper": r.upper_deviation,
            "unit": r.unit,
            "measurement_id": r.measurement_id,
        }
        for r in requirements
    ]
    commit = subprocess.run(
        ["git", "rev-parse", "--short", "HEAD"], cwd=REPO, capture_output=True, text=True
    ).stdout.strip()
    branch = subprocess.run(
        ["git", "branch", "--show-current"], cwd=REPO, capture_output=True, text=True
    ).stdout.strip()
    tech = {
        "meta": {
            "branch": branch,
            "commit": commit,
            "captured_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
            "method": "tools/tech_data.py runs the branch readers (OpenCascade STEP reader, A02 CSV reader, matching prompt, hole re-measure, blend naming) on the case files without the language model",
        },
        "parts": parts,
        "np01": {"a02": a02_rows, "prompt_example": example, "faces": face_graph},
        "graph": graph_data(),
        "tooling": tooling_data(files),
        "schema": {
            "system": SYSTEM,
            "strategies": [s.value for s in Strategy],
            "measures": [m.value for m in Measure],
            "required": MATCHING_SCHEMA["properties"]["elements"]["items"]["required"],
        },
    }
    data = DECK / "src" / "data"
    (data / "tech.json").write_text(json.dumps(tech, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (DECK / "src" / "core" / "js" / "tech-data.js").write_text(
        f"window.deckTech = {json.dumps(tech, ensure_ascii=False)}\n", encoding="utf-8"
    )
    first = parts[0]
    numbers = {
        "tech_np01_faces": first["faces"],
        "tech_np01_planes": first["kinds"].get("plane", 0),
        "tech_np01_cylinders": first["kinds"].get("cylinder", 0),
        "tech_np01_entities": first["entities"],
        "tech_np01_read_ms": first["read_ms"],
        "tech_np01_rows": first["rows"],
        "tech_np01_elements": len(first["elements"]),
        "tech_np01_prompt_chars": first["prompt_chars"],
        "tech_np01_neighbors_avg": first["neighbors_avg"],
        "tech_strategies": len(Strategy),
        "tech_measures": len(Measure),
        "tech_parts": len(parts),
        "tech_npk_faces": parts[4]["faces"],
        "tech_fz_faces": parts[5]["faces"],
        "tech_fz_blends": len(parts[5]["blends"]),
        "tech_np01_adjacency": sum(len(f.neighbors) for f in (*shape.planes, *shape.cylinders, *shape.surfaces)) // 2,
        "tech_graph_nodes": len(NEEDS),
        "tech_graph_edges": len(EDGES),
    }
    notes = {
        "tech_np01_faces": "Faces OpenCascade reads from NP-01.step",
        "tech_np01_planes": "Plane faces in NP-01",
        "tech_np01_cylinders": "Cylinder faces in NP-01",
        "tech_np01_entities": "STEP entities in NP-01.step",
        "tech_np01_read_ms": "Time to read NP-01.step with OpenCascade, one local run",
        "tech_np01_rows": "A02 rows of NP-01",
        "tech_np01_elements": "A02 elements of NP-01 after grouping by element_id",
        "tech_np01_prompt_chars": "Characters of the NP-01 matching prompt sent to the model",
        "tech_np01_neighbors_avg": "Average neighbour faces per face in NP-01",
        "tech_strategies": "Strategies the model may choose for an element",
        "tech_measures": "Measures the model may assign to an A02 row",
        "tech_parts": "Parts read: NP-01 to NP-04, the defense part NP-K and the test plate FZ-LPLATE",
        "tech_npk_faces": "Faces OpenCascade reads from NP-K.step",
        "tech_fz_faces": "Faces of the chamfered test plate FZ-LPLATE (FreeCAD library, CC BY 3.0)",
        "tech_fz_blends": "FZ-LPLATE faces that are cones, tori, spheres or freeform",
        "tech_np01_adjacency": "Pairs of NP-01 faces that share an edge",
        "tech_graph_nodes": "NP-01 operations in the dependency graph",
        "tech_graph_edges": "Dependencies from the shop documents (FR01, FR02, N04, N06, A05_02 notes) for NP-01",
    }
    entries = {
        key: {"value": value, "source": SOURCE, "note": notes[key]}
        for key, value in numbers.items()
    }
    entries["tech_np01_read_ms"]["unit"] = " мс"
    entries["tech_np01_neighbors_avg"]["digits"] = 1
    (data / "numbers.tech.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"tech.json from {branch}@{commit}: "
        + ", ".join(f"{p['part']} {p['faces']} faces {p['kinds']} {p['rows']} rows" for p in parts)
    )


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
