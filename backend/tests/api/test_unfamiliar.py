import asyncio
import csv
import io
import shutil
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.seed import seed
from tests.api.conftest import DATA_DIR

PARTS = Path(__file__).parent / "parts"
DEFENSE = DATA_DIR / "defense" / "np-k" / "initial"
MACHINES = "!A05_01_Оборудование.csv"
BLEND_KINDS = {"hole_chamfer", "edge_fillet", "sphere"}

type Row = dict[str, str]
type Report = dict[str, Any]
type Reseed = Callable[[Callable[[list[Row]], None]], None]


def _upload(client: TestClient, folder: Path, availability: bytes | None = None) -> Report:
    def content(pattern: str) -> bytes:
        return next(iter(sorted(folder.glob(pattern)))).read_bytes()

    files = {
        "step": ("part.step", content("*.step"), "application/octet-stream"),
        "requirements": ("req.csv", content("*_Требования.csv"), "text/csv"),
        "task": ("task.docx", content("*_Задание.docx"), "application/octet-stream"),
    }
    if availability is not None:
        files["availability"] = ("a.csv", availability, "text/csv")
    response = client.post("/api/v1/runs", files=files)
    assert response.status_code == 201, response.text
    report: Report = client.get(f"/api/v1/runs/{response.json()['run_id']}").json()
    return report


def _topics(report: Report) -> set[str]:
    return {q["topic"] for q in report["questions"]}


def _assert_every_step_has_a_card(report: Report) -> None:
    cards = {c["number"] for c in report["cards"]}
    if report["control"]:
        cards.add(report["control"]["number"])
    assert all(s["number"] in cards for s in report["steps"] if s["kind"] != "transport")


@pytest.fixture
def reseed(client: TestClient, tmp_path: Path) -> Iterator[Reseed]:
    def apply(mutate: Callable[[list[Row]], None]) -> None:
        shutil.copytree(DATA_DIR / "reference", tmp_path / "reference")
        shutil.copytree(DATA_DIR / "knowledge", tmp_path / "knowledge")
        path = tmp_path / "reference" / MACHINES
        reader = csv.DictReader(io.StringIO(path.read_text(encoding="utf-8-sig")))
        rows = list(reader)
        mutate(rows)
        buffer = io.StringIO()
        writer = csv.DictWriter(buffer, fieldnames=reader.fieldnames or [])
        writer.writeheader()
        writer.writerows(rows)
        path.write_text(buffer.getvalue(), encoding="utf-8-sig")
        asyncio.run(seed(tmp_path))

    yield apply
    asyncio.run(seed(DATA_DIR))


def _set(rows: list[Row], machines: tuple[str, ...], **values: str) -> None:
    for row in rows:
        if row["machine_id"] in machines:
            row.update(values)


def test_defense_step_is_matched_by_its_own_cylinder(client: TestClient) -> None:
    report = _upload(client, DEFENSE)
    step = next(m for m in report["geometry"]["matches"] if m["element_id"] == "H01-S")
    assert step["status"] == "matched" and step["side"] == "bottom"
    assert step["depth_mm"] == 3 and ["diameter", 16.0] in step["measured"]
    assert not report["questions"] and not report["blocked"]
    _assert_every_step_has_a_card(report)


def test_chamfered_plate_holes_are_through_and_lack_a_drill(client: TestClient) -> None:
    report = _upload(client, PARTS / "fz-lplate")
    holes = [m for m in report["geometry"]["matches"] if m["element_id"].startswith("H")]
    assert len(holes) == 5
    assert all(h["status"] == "matched" and h["side"] == "both" for h in holes)
    assert all(h["depth_mm"] == 4 for h in holes)
    assert {"no_tool_for_element", "geometry_unsupported"} <= _topics(report)
    assert "OP40" not in {s["operation_id"] for s in report["steps"]}
    _assert_every_step_has_a_card(report)


def test_pocket_narrower_than_cutter_blocks_milling(client: TestClient) -> None:
    report = _upload(client, PARTS / "mf-07")
    blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
    assert "wider_than_pocket" in blocked["OP30"]
    topics = _topics(report)
    assert "blocked_operation" in topics
    assert topics & {"rule_doubt", "no_operation"}
    oblique = [e for e in report["geometry"]["extras"] if e["kind"] == "oblique_plane"]
    assert oblique and all(e["decision"] for e in oblique)
    _assert_every_step_has_a_card(report)


def test_blended_part_names_chamfers_fillets_and_sphere(client: TestClient) -> None:
    report = _upload(client, PARTS / "bl-01")
    geometry = report["geometry"]
    assert geometry["matcher"]
    statuses = {m["element_id"]: (m["strategy"], m["status"]) for m in geometry["matches"]}
    assert statuses["H01"] == ("hole", "matched")
    assert statuses["H02"] == ("hole", "matched")
    kinds = {e["kind"]: e for e in geometry["extras"]}
    assert kinds["hole_chamfer"]["explained_by"] == "H01"
    assert "1×45°" in kinds["hole_chamfer"]["detail"]
    assert "R1.5" in " ".join(e["detail"] for e in geometry["extras"] if e["kind"] == "edge_fillet")
    assert "R3" in " ".join(e["detail"] for e in geometry["extras"] if e["kind"] == "edge_fillet")
    assert "sphere" in kinds
    blends = [e for e in geometry["extras"] if e["kind"] in BLEND_KINDS]
    assert blends and all(e["decision"] for e in blends)
    texts = " ".join(q["text"] for q in report["questions"])
    for extra in blends:
        if extra["decision"].startswith("engineer"):
            assert extra["face_id"] in texts
    _assert_every_step_has_a_card(report)


def test_all_machines_unavailable_blocks_every_operation(client: TestClient) -> None:
    off = "machine_id,available\n" + "".join(
        f"{m},no\n" for m in ("M01", "M02", "M03", "Q01", "LOG01")
    )
    report = _upload(client, DEFENSE, off.encode())
    assert not report["steps"]
    assert {"OP10", "OP40", "OP80"} <= {b["operation_id"] for b in report["blocked"]}


def test_unknown_machine_in_availability_raises_a_question(client: TestClient) -> None:
    report = _upload(client, DEFENSE, b"machine_id,available\nM99,no\n")
    assert "availability_unknown_machine" in _topics(report)


def test_unclear_availability_value_is_rejected(client: TestClient) -> None:
    folder = DEFENSE
    files = {
        "step": ("p.step", next(folder.glob("*.step")).read_bytes(), "application/octet-stream"),
        "requirements": ("r.csv", next(folder.glob("*_Требования.csv")).read_bytes(), "text/csv"),
        "task": ("t.docx", next(folder.glob("*_Задание.docx")).read_bytes(), "text/plain"),
        "availability": ("a.csv", b"machine_id,available\nM01,maybe\n", "text/csv"),
    }
    response = client.post("/api/v1/runs", files=files)
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_case_file"


def test_slow_spindles_block_operations_instead_of_leaving_bare_steps(
    client: TestClient, reseed: Reseed
) -> None:
    def slow(rows: list[Row]) -> None:
        _set(rows, ("M01", "M02"), max_spindle_rpm="1500", max_feed_mm_min="200")
        _set(rows, ("M03",), max_spindle_rpm="900", max_feed_mm_min="80")

    reseed(slow)
    report = _upload(client, DEFENSE)
    blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
    assert {"OP10", "OP20", "OP30", "OP40"} <= set(blocked)
    assert "below_mode" in blocked["OP40"] and "M03" in blocked["OP40"]
    _assert_every_step_has_a_card(report)
    for card in report["cards"]:
        for transition in card["transitions"]:
            if transition["mode"]:
                assert transition["mode"]["rpm"] <= 1500


def test_coarse_positioning_rejects_toleranced_operations(
    client: TestClient, reseed: Reseed
) -> None:
    reseed(lambda rows: _set(rows, ("M01", "M02", "M03"), positioning_limit_mm="0.5"))
    report = _upload(client, DEFENSE)
    blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
    assert "positioning_limit_0.5_coarser_than_tolerance_0.1" in blocked["OP20"]
    assert "OP40" in blocked


def test_machine_missing_from_operations_table_is_explained(
    client: TestClient, reseed: Reseed
) -> None:
    def add_machine(rows: list[Row]) -> None:
        _set(rows, ("M01", "M02"), available="no")
        rows.append({**rows[0], "machine_id": "M04", "model": "УЦ-Ф5-04", "available": "yes"})

    reseed(add_machine)
    report = _upload(client, DEFENSE)
    blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
    assert "M04: machine_not_listed_for_operation_in_A05_02" in blocked["OP10"]
    assert all(s["machine_id"] != "M04" for s in report["steps"])


def test_untidy_machine_table_is_read(client: TestClient, reseed: Reseed) -> None:
    def untidy(rows: list[Row]) -> None:
        _set(rows, ("M01",), max_spindle_rpm="5 000", max_feed_mm_min="300,0", available="Да")

    reseed(untidy)
    machines = client.get("/api/v1/reference/catalog").json()["machines"]
    first = next(m for m in machines if m["machine_id"] == "M01")
    assert first["max_spindle_rpm"] == 5000 and first["max_feed_mm_min"] == 300
    report = _upload(client, DEFENSE)
    modes = [t["mode"] for c in report["cards"] for t in c["transitions"] if t["mode"]]
    assert modes and all(m["rpm"] <= 5000 and m["feed"] <= 300 for m in modes)


def test_small_tool_magazine_moves_work_to_another_machine(
    client: TestClient, reseed: Reseed
) -> None:
    reseed(lambda rows: _set(rows, ("M01",), tool_slots="3"))
    report = _upload(client, DEFENSE)
    checks = {c["check"]: c["status"] for c in report["checks"]}
    assert checks["magazine"] == "repaired"
    assert any(
        r["check"] == "magazine" and r["action"]["params"].get("machine") == "M01"
        for r in report["repairs"]
    )
    assert not report["blocked"]
    tools_on_m01 = {
        t["tool"]["resource_id"]
        for c in report["cards"]
        if c["machine_id"] == "M01"
        for t in c["transitions"]
        if t["tool"] and t["mode"]
    }
    assert len(tools_on_m01) <= 3
    _assert_every_step_has_a_card(report)
