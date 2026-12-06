import os
from dataclasses import replace
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import LanguageProvider, load_settings
from tests.api.conftest import DATA_DIR

MILLING = {"OP10", "OP20", "OP25", "OP30"}


def test_demo_parts_are_listed(client: TestClient) -> None:
    parts = client.get("/api/v1/runs/demo").json()["parts"]
    assert {"np-01", "np-02", "np-03", "np-04"} <= set(parts)


def test_demo_runs_build_full_route(client: TestClient, demo_runs: dict[str, str]) -> None:
    for part, run_id in demo_runs.items():
        report = client.get(f"/api/v1/runs/{run_id}").json()
        assert report["task"]["part_id"] == part.upper()
        operations = [s["operation_id"] for s in report["steps"]]
        assert operations[0] == "OP10" and operations[-1] == "OP80"
        assert {"OP20", "OP30", "OP40", "OP50", "OP60", "OP75"} <= set(operations)
        assert not report["blocked"]
        statuses = {m["element_id"]: m["status"] for m in report["geometry"]["matches"]}
        assert statuses["H04"] == "matched" and statuses["P01"] == "matched"
        assert [r["machine_id"] for r in report["forecast"]["risks"]] == ["M01", "M02", "M03"]
        assert report["control"]["controls"]
        assert report["agents"][0]["agent"] == "machines"
        assert {a["agent"] for a in report["agents"]} == {
            "machines",
            "requirements",
            "geometry",
            "route",
            "transitions",
            "verifier",
            "documents",
        }
        assert report["status"] == "completed"
        assert all(c["status"] == "passed" for c in report["checks"])


def test_route_links_follow_order_and_cite_rules(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    report = client.get(f"/api/v1/runs/{demo_runs['np-01']}").json()
    position = {s["operation_id"]: i for i, s in enumerate(report["steps"])}
    links = report["links"]
    assert links
    assert all(position[link["before"]] < position[link["after"]] for link in links)
    assert any(link["rule"]["kind"] == "rule" and link["rule"]["text"] for link in links)


def test_demo_parts_follow_the_work_envelopes(client: TestClient) -> None:
    excluded = {
        "np-05": set(),
        "np-06": {"M03"},
        "np-07": {"M02", "M03"},
        "np-08": {"M03"},
        "np-09": set(),
        "np-10": {"M03"},
    }
    for part, machines in excluded.items():
        response = client.post(f"/api/v1/runs/demo/{part}", json={"availability": {}})
        assert response.status_code == 201, response.text
        report = client.get(f"/api/v1/runs/{response.json()['run_id']}").json()
        assert report["status"] == "completed" and not report["blocked"]
        assert all(m["status"] == "matched" for m in report["geometry"]["matches"])
        assert all(c["status"] == "passed" for c in report["checks"])
        drilling = next(s for s in report["steps"] if s["operation_id"] == "OP40")
        rejected = {c["machine_id"] for c in drilling["candidates"] if not c["eligible"]}
        assert rejected == machines
        operations = {s["operation_id"] for s in report["steps"]}
        assert ("OP70" in operations) == (part in {"np-06", "np-09"})


def test_geometry_matches_model_size(client: TestClient, demo_runs: dict[str, str]) -> None:
    body = client.get(f"/api/v1/runs/{demo_runs['np-01']}/geometry").json()
    low, high = body["box"]["low"], body["box"]["high"]
    assert [round(h - lo, 3) for lo, h in zip(low, high, strict=True)] == [104, 68, 16]
    assert any(abs(c["radius"] - 5) < 1e-6 for c in body["cylinders"])


def test_documents_download(client: TestClient, demo_runs: dict[str, str]) -> None:
    run_id = demo_runs["np-01"]
    kinds = {d["kind"] for d in client.get(f"/api/v1/runs/{run_id}/documents").json()["documents"]}
    assert {"route_card", "operation_cards", "summary", "workbook", "sketch", "package"} <= kinds
    response = client.get(f"/api/v1/runs/{run_id}/documents/route_card")
    assert response.status_code == 200
    assert response.content[:2] == b"PK"
    assert client.get(f"/api/v1/runs/{run_id}/documents/sketch").content[:4] == b"%PDF"


def test_rerun_without_m01_moves_work(client: TestClient, demo_runs: dict[str, str]) -> None:
    base = demo_runs["np-01"]
    response = client.post(f"/api/v1/runs/{base}/rerun", json={"availability": {"M01": False}})
    assert response.status_code == 201
    other = response.json()["run_id"]
    report = client.get(f"/api/v1/runs/{other}").json()
    assert report["parent_run_id"] == base
    assert all(s["machine_id"] != "M01" for s in report["steps"])
    comparison = client.get(f"/api/v1/runs/{base}/compare/{other}").json()
    assert ["M01", True, False] in comparison["availability_changes"]
    assert any(s["change"] == "reassigned" and s["before"] == "M01" for s in comparison["steps"])


def test_milling_blocked_without_m01_and_m02(client: TestClient, demo_runs: dict[str, str]) -> None:
    response = client.post(
        f"/api/v1/runs/{demo_runs['np-02']}/rerun",
        json={"availability": {"M01": False, "M02": False}},
    )
    report = client.get(f"/api/v1/runs/{response.json()['run_id']}").json()
    blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
    assert MILLING <= set(blocked)
    assert all(reason for reason in blocked.values())
    assert all(s["machine_id"] not in {"M01", "M02"} for s in report["steps"])
    assert "base_operation_blocked" in {q["topic"] for q in report["questions"]}
    checks = {c["check"]: c["status"] for c in report["checks"]}
    assert checks["prerequisites"] == "warning"


def test_upload_run_matches_demo(client: TestClient) -> None:
    folder = DATA_DIR / "parts" / "np-03"
    files = {
        "step": ("NP-03.step", _file(folder, "*.step"), "application/octet-stream"),
        "requirements": ("req.csv", _file(folder, "*_Требования.csv"), "text/csv"),
        "task": ("task.docx", _file(folder, "*_Задание.docx"), "application/octet-stream"),
        "availability": ("a.csv", b"machine_id,available\nM02,no\n", "text/csv"),
    }
    response = client.post("/api/v1/runs", files=files)
    assert response.status_code == 201, response.text
    report = client.get(f"/api/v1/runs/{response.json()['run_id']}").json()
    assert report["task"]["part_id"] == "NP-03"
    assert ["M02", False, True] in report["availability"]
    assert all(s["machine_id"] != "M02" for s in report["steps"])


def test_invalid_step_is_rejected(client: TestClient) -> None:
    folder = DATA_DIR / "parts" / "np-01"
    files = {
        "step": ("broken.step", b"not a step file", "application/octet-stream"),
        "requirements": ("req.csv", _file(folder, "*_Требования.csv"), "text/csv"),
        "task": ("task.docx", _file(folder, "*_Задание.docx"), "application/octet-stream"),
    }
    response = client.post("/api/v1/runs", files=files)
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_step_model"


def test_unknown_run_is_404(client: TestClient) -> None:
    response = client.get("/api/v1/runs/run-missing")
    assert response.status_code == 404
    assert response.json()["code"] == "run_not_found"


def _file(folder: Path, pattern: str) -> bytes:
    return next(folder.glob(pattern)).read_bytes()


def test_briefing_is_empty_until_generated(client: TestClient, demo_runs: dict[str, str]) -> None:
    response = client.get(f"/api/v1/runs/{demo_runs['np-02']}/briefing")
    assert response.status_code == 200
    assert response.json() == {"briefing": None}
    assert client.get("/api/v1/runs/run-missing/briefing").status_code == 404


def test_planning_needs_a_language_model(client: TestClient) -> None:
    settings = replace(load_settings(os.environ), language_provider=LanguageProvider.NONE)
    with TestClient(create_app(settings)) as offline:
        response = offline.post("/api/v1/runs/demo/np-02", json={"availability": {}})
        assert response.status_code == 503
        assert response.json()["code"] == "language_model_unavailable"
        assert offline.post("/api/v1/runs/run-missing/briefing").status_code == 404
