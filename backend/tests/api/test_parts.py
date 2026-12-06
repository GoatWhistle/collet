from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.api.conftest import DATA_DIR

NP02 = DATA_DIR / "parts" / "np-02"
NON_MILLING = ("M03", "Q01", "LOG01")

type Files = dict[str, tuple[str, bytes, str]]


def _content(folder: Path, pattern: str) -> bytes:
    return next(iter(sorted(folder.glob(pattern)))).read_bytes()


def _files(with_task: bool) -> Files:
    files: Files = {
        "step": ("bracket-17.step", _content(NP02, "*.step"), "application/octet-stream"),
        "requirements": ("req.csv", _content(NP02, "*_Требования.csv"), "text/csv"),
    }
    if with_task:
        files["task"] = ("task.docx", _content(NP02, "*_Задание.docx"), "application/octet-stream")
    return files


@pytest.fixture
def uploaded(client: TestClient) -> Iterator[dict[str, Any]]:
    response = client.post("/api/v1/parts", files=_files(True), data={"designation": "BR-17"})
    assert response.status_code == 201, response.text
    part: dict[str, Any] = response.json()
    yield part
    client.delete(f"/api/v1/parts/{part['part_id']}")


def test_case_parts_are_listed_first(client: TestClient) -> None:
    parts = client.get("/api/v1/parts").json()["parts"]
    case = [p for p in parts if p["source"] == "case"]
    assert [p["part_id"] for p in case] == [f"np-{n:02d}" for n in range(1, 11)]
    assert parts[: len(case)] == case
    first = case[0]
    assert first["designation"] == "NP-01" and first["has_task"]
    assert first["name"] and first["material"]
    assert first["size_mm"] == [104, 68, 16]
    assert first["element_count"] > 0


def test_uploaded_part_is_stored_and_runs(client: TestClient, uploaded: dict[str, Any]) -> None:
    part_id = uploaded["part_id"]
    assert part_id.startswith("part-")
    assert uploaded["source"] == "upload" and uploaded["designation"] == "BR-17"
    assert uploaded["step_name"] == "bracket-17.step" and uploaded["has_task"]
    assert uploaded["run_count"] == 0
    listed = client.get("/api/v1/parts").json()["parts"]
    assert next(p for p in listed if p["source"] == "upload")["part_id"] == part_id
    assert client.get(f"/api/v1/parts/{part_id}").json() == uploaded

    geometry = client.get(f"/api/v1/parts/{part_id}/geometry").json()
    low, high = geometry["box"]["low"], geometry["box"]["high"]
    sizes = [round(h - lo, 3) for lo, h in zip(low, high, strict=True)]
    assert sizes == uploaded["size_mm"]
    assert geometry["cylinders"]

    response = client.post(
        f"/api/v1/parts/{part_id}/runs",
        data={"machine_ids": ["M02", *NON_MILLING]},
    )
    assert response.status_code == 201, response.text
    run_id = response.json()["run_id"]
    report = client.get(f"/api/v1/runs/{run_id}").json()
    availability = {row[0]: row[1] for row in report["availability"]}
    assert availability["M01"] is False and availability["M02"] is True
    assert report["steps"] and all(s["machine_id"] != "M01" for s in report["steps"])
    assert client.get(f"/api/v1/parts/{part_id}").json()["run_count"] == 1
    summary = next(r for r in client.get("/api/v1/runs").json()["runs"] if r["run_id"] == run_id)
    assert summary["part_id"] == part_id and summary["designation"] == "NP-02"

    assert client.delete(f"/api/v1/parts/{part_id}").status_code == 204
    assert client.get(f"/api/v1/parts/{part_id}").json()["code"] == "part_not_found"
    assert client.get(f"/api/v1/runs/{run_id}").status_code == 200
    assert client.get(f"/api/v1/runs/{run_id}/geometry").status_code == 200


def test_demo_run_is_linked_to_its_case_part(client: TestClient) -> None:
    response = client.post("/api/v1/runs/demo/np-03", json={"availability": {}})
    run_id = response.json()["run_id"]
    summary = next(r for r in client.get("/api/v1/runs").json()["runs"] if r["run_id"] == run_id)
    assert summary["part_id"] == "np-03" and summary["designation"] == "NP-03"
    assert client.get("/api/v1/parts/np-03").json()["run_count"] >= 1


def test_part_without_task_needs_one(client: TestClient) -> None:
    response = client.post("/api/v1/parts", files=_files(False))
    assert response.status_code == 201, response.text
    part = response.json()
    try:
        assert part["designation"] == "bracket-17" and not part["has_task"]
        assert part["name"] is None and part["material"] is None
        missing = client.post(f"/api/v1/parts/{part['part_id']}/runs")
        assert missing.status_code == 422
        assert missing.json()["code"] == "task_required"
        task = ("task.docx", _content(NP02, "*_Задание.docx"), "application/octet-stream")
        with_task = client.post(f"/api/v1/parts/{part['part_id']}/runs", files={"task": task})
        assert with_task.status_code == 201, with_task.text
    finally:
        client.delete(f"/api/v1/parts/{part['part_id']}")


def test_broken_files_are_rejected_and_not_stored(client: TestClient) -> None:
    before = len(client.get("/api/v1/parts").json()["parts"])
    broken_step = _files(True) | {"step": ("bad.step", b"not a step file", "text/plain")}
    response = client.post("/api/v1/parts", files=broken_step)
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_case_file"
    broken_task = _files(True) | {"task": ("task.docx", b"not a docx", "text/plain")}
    assert client.post("/api/v1/parts", files=broken_task).json()["code"] == "invalid_case_file"
    broken_csv = _files(True) | {"requirements": ("req.csv", b"a,b\n1,2\n", "text/csv")}
    assert client.post("/api/v1/parts", files=broken_csv).json()["code"] == "invalid_case_file"
    assert len(client.get("/api/v1/parts").json()["parts"]) == before


def test_unknown_part_and_machine(client: TestClient) -> None:
    assert client.get("/api/v1/parts/nope").status_code == 404
    assert client.get("/api/v1/parts/nope/geometry").json()["code"] == "part_not_found"
    assert client.delete("/api/v1/parts/nope").status_code == 404
    assert client.post("/api/v1/parts/nope/runs").status_code == 404
    response = client.post("/api/v1/parts/np-01/runs", data={"machine_ids": ["M01", "X99"]})
    assert response.status_code == 422
    assert response.json()["code"] == "machine_not_found"


def test_stored_task_is_read(client: TestClient) -> None:
    response = client.get("/api/v1/parts/np-03/task")
    assert response.status_code == 200, response.text
    task = response.json()
    assert task["part_id"] == "NP-03" and task["name"] and task["material"]
    assert task["blank_mm"] == [106, 76, 20] and task["part_mm"] == [102, 72, 16]
    assert task["batch"] > 0 and task["horizon_h"] > 0
    assert task["elements"] and task["forecast_at"]


def test_part_without_task_has_no_stored_task(client: TestClient) -> None:
    response = client.post("/api/v1/parts", files=_files(False))
    assert response.status_code == 201, response.text
    part_id = response.json()["part_id"]
    try:
        missing = client.get(f"/api/v1/parts/{part_id}/task")
        assert missing.status_code == 404
        assert missing.json()["code"] == "task_not_found"
    finally:
        client.delete(f"/api/v1/parts/{part_id}")
    assert client.get("/api/v1/parts/nope/task").json()["code"] == "part_not_found"
