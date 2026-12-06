from typing import Any

from fastapi.testclient import TestClient


def _report(client: TestClient, run_id: str) -> dict[str, Any]:
    report: dict[str, Any] = client.get(f"/api/v1/runs/{run_id}").json()
    return report


def _rerun(client: TestClient, run_id: str, **body: Any) -> dict[str, Any]:
    response = client.post(f"/api/v1/runs/{run_id}/rerun", json={"availability": {}, **body})
    assert response.status_code == 201, response.text
    return _report(client, response.json()["run_id"])


def _contested(report: dict[str, Any]) -> dict[str, Any]:
    return next(s for s in report["steps"] if sum(1 for c in s["candidates"] if c["eligible"]) >= 2)


def test_machines_are_recomputed_first(client: TestClient, demo_runs: dict[str, str]) -> None:
    report = _report(client, demo_runs["np-01"])
    first = report["agents"][0]
    assert first["agent"] == "machines"
    assert {"risk_M01", "load_M01"} <= {name for name, _ in first["metrics"]}


def test_full_load_moves_work_to_another_machine(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    base = _report(client, demo_runs["np-01"])
    step = _contested(base)
    busy = step["machine_id"]
    report = _rerun(client, demo_runs["np-01"], load={busy: 100})
    assert [busy, 100.0, True] in report["load"]
    moved = next(s for s in report["steps"] if s["operation_id"] == step["operation_id"])
    assert moved["machine_id"] != busy
    rejected = next(c for c in moved["candidates"] if c["machine_id"] == busy)
    assert rejected["rejected_because"]["code"] == "machine_fully_loaded"


def test_load_weighs_against_risk(client: TestClient, demo_runs: dict[str, str]) -> None:
    base = _report(client, demo_runs["np-01"])
    step = _contested(base)
    busy = step["machine_id"]
    report = _rerun(client, demo_runs["np-01"], load={busy: 99})
    moved = next(s for s in report["steps"] if s["operation_id"] == step["operation_id"])
    chosen = next(c for c in moved["candidates"] if c["machine_id"] == moved["machine_id"])
    assert chosen["load_pct"] < 99
    assert "/99" in moved["reason"]["text"] or moved["machine_id"] != busy


def test_load_out_of_range_is_rejected(client: TestClient, demo_runs: dict[str, str]) -> None:
    response = client.post(
        f"/api/v1/runs/{demo_runs['np-01']}/rerun", json={"availability": {}, "load": {"M01": 140}}
    )
    assert response.status_code == 422


def test_machine_load_is_stored_and_used(client: TestClient) -> None:
    response = client.patch("/api/v1/reference/machines/M02", json={"load_pct": 60})
    assert response.status_code == 200, response.text
    assert response.json()["load_pct"] == 60
    try:
        machines = client.get("/api/v1/reference/catalog").json()["machines"]
        assert next(m for m in machines if m["machine_id"] == "M02")["load_pct"] == 60
        run = client.post("/api/v1/runs/demo/np-01", json={"availability": {}})
        report = _report(client, run.json()["run_id"])
        assert ["M02", 60.0, False] in report["load"]
    finally:
        client.patch("/api/v1/reference/machines/M02", json={"load_pct": 0})


def test_part_run_takes_load_from_the_wizard(client: TestClient) -> None:
    response = client.post(
        "/api/v1/parts/np-01/runs",
        data={"load": '{"M01": 100}', "machine_ids": ["M01", "M02", "M03", "Q01", "LOG01"]},
    )
    assert response.status_code == 201, response.text
    report = _report(client, response.json()["run_id"])
    assert ["M01", 100.0, True] in report["load"]
    assert all(s["machine_id"] != "M01" for s in report["steps"])


def test_part_run_rejects_bad_load(client: TestClient) -> None:
    too_high = client.post("/api/v1/parts/np-01/runs", data={"load": '{"M01": 140}'})
    assert too_high.status_code == 422
    unknown = client.post("/api/v1/parts/np-01/runs", data={"load": '{"X99": 10}'})
    assert unknown.json()["code"] == "machine_not_found"
