import asyncio
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.seed import seed
from tests.api.conftest import DATA_DIR

NEW_MACHINE = "M09"
NEW_TOOL = "T99"


def _catalog(client: TestClient) -> dict[str, Any]:
    catalog: dict[str, Any] = client.get("/api/v1/reference/catalog").json()
    return catalog


def _machine_like_m01(client: TestClient, **changes: Any) -> dict[str, Any]:
    m01 = next(m for m in _catalog(client)["machines"] if m["machine_id"] == "M01")
    return {
        **{k: v for k, v in m01.items() if k != "machine_id"},
        "machine_id": NEW_MACHINE,
        "model": "УЦ-Ф3-09",
        "like_machine_id": "M01",
        **changes,
    }


@pytest.fixture
def new_machine(client: TestClient) -> Iterator[dict[str, Any]]:
    response = client.post("/api/v1/reference/machines", json=_machine_like_m01(client))
    assert response.status_code == 201, response.text
    yield response.json()
    client.delete(f"/api/v1/reference/machines/{NEW_MACHINE}")


def test_machine_like_m01_takes_over_milling(
    client: TestClient, new_machine: dict[str, Any]
) -> None:
    assert new_machine["machine_id"] == NEW_MACHINE and new_machine["available"]
    catalog = _catalog(client)
    assert catalog["machines"][-1]["machine_id"] == NEW_MACHINE
    for operation in catalog["operations"]:
        listed = NEW_MACHINE in operation["machine_ids"]
        assert listed == (operation["operation_id"] in new_machine["operation_ids"])
    tooling = [r for r in catalog["resources"] if "M01" in r["machine_ids"]]
    assert tooling and all(NEW_MACHINE in r["machine_ids"] for r in tooling)
    assert all(
        NEW_MACHINE in m["machine_ids"] for m in catalog["modes"] if "M01" in m["machine_ids"]
    )

    response = client.post(
        "/api/v1/parts/np-01/runs", data={"machine_ids": [NEW_MACHINE, "Q01", "LOG01"]}
    )
    assert response.status_code == 201, response.text
    run_id = response.json()["run_id"]
    report = client.get(f"/api/v1/runs/{run_id}").json()
    machining = [s for s in report["steps"] if s["kind"] == "machining"]
    assert machining and all(s["machine_id"] == NEW_MACHINE for s in machining)
    assert not report["blocked"]
    assert NEW_MACHINE not in {r["machine_id"] for r in report["forecast"]["risks"]}
    missing = [q for q in report["questions"] if q["topic"] == "forecast_missing"]
    assert any(NEW_MACHINE in q["text"] for q in missing)

    patched = client.patch(f"/api/v1/reference/machines/{NEW_MACHINE}", json={"available": False})
    assert patched.status_code == 200 and patched.json()["available"] is False

    assert client.delete(f"/api/v1/reference/machines/{NEW_MACHINE}").status_code == 204
    catalog = _catalog(client)
    assert all(m["machine_id"] != NEW_MACHINE for m in catalog["machines"])
    for table in ("operations", "resources", "modes"):
        assert all(NEW_MACHINE not in row["machine_ids"] for row in catalog[table])
    rerun = client.post(f"/api/v1/runs/{run_id}/rerun", json={"availability": {}})
    assert rerun.status_code == 201, rerun.text
    after = client.get(f"/api/v1/runs/{rerun.json()['run_id']}").json()
    assert all(s["machine_id"] != NEW_MACHINE for s in after["steps"])


def test_machine_errors(client: TestClient, new_machine: dict[str, Any]) -> None:
    duplicate = client.post("/api/v1/reference/machines", json=_machine_like_m01(client))
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "machine_exists"
    unknown_operation = _machine_like_m01(client, machine_id="M10", operation_ids=["OP999"])
    response = client.post("/api/v1/reference/machines", json=unknown_operation)
    assert response.status_code == 422
    assert response.json()["code"] == "operation_not_found"
    unknown_template = _machine_like_m01(client, machine_id="M10", like_machine_id="X1")
    response = client.post("/api/v1/reference/machines", json=unknown_template)
    assert response.status_code == 422
    assert response.json()["code"] == "machine_not_found"
    bad_id = _machine_like_m01(client, machine_id="M 10")
    assert client.post("/api/v1/reference/machines", json=bad_id).status_code == 422
    assert all(m["machine_id"] != "M10" for m in _catalog(client)["machines"])
    missing = client.patch("/api/v1/reference/machines/X1", json={"available": True})
    assert missing.status_code == 404
    assert missing.json()["code"] == "machine_not_found"
    assert client.delete("/api/v1/reference/machines/X1").status_code == 404


def test_add_and_delete_tool(client: TestClient) -> None:
    body = {
        "resource_id": NEW_TOOL,
        "category": "Режущий инструмент",
        "description": "Концевая фреза Ø6",
        "diameter_mm": 6,
        "work_length_mm": 18,
        "machine_ids": ["M01", "M02"],
    }
    response = client.post("/api/v1/reference/resources", json=body)
    try:
        assert response.status_code == 201, response.text
        assert response.json() == {**body, "diameter_mm": 6.0, "work_length_mm": 18.0, "note": ""}
        resources = _catalog(client)["resources"]
        assert resources[-1]["resource_id"] == NEW_TOOL
        duplicate = client.post("/api/v1/reference/resources", json=body)
        assert duplicate.status_code == 409
        assert duplicate.json()["code"] == "resource_exists"
        unknown = {**body, "resource_id": "T98", "machine_ids": ["X1"]}
        response = client.post("/api/v1/reference/resources", json=unknown)
        assert response.status_code == 422
        assert response.json()["code"] == "machine_not_found"
    finally:
        deleted = client.delete(f"/api/v1/reference/resources/{NEW_TOOL}")
    assert deleted.status_code == 204
    missing = client.delete(f"/api/v1/reference/resources/{NEW_TOOL}")
    assert missing.status_code == 404
    assert missing.json()["code"] == "resource_not_found"


def test_deleting_a_tool_in_use_blocks_its_operations(client: TestClient) -> None:
    assert client.delete("/api/v1/reference/resources/T02").status_code == 204
    try:
        response = client.post("/api/v1/parts/np-01/runs")
        assert response.status_code == 201, response.text
        report = client.get(f"/api/v1/runs/{response.json()['run_id']}").json()
        blocked = {b["operation_id"]: b["reason"]["text"] for b in report["blocked"]}
        assert "OP20" in blocked and "tool_not_in_catalog" in blocked["OP20"]
        assert report["questions"]
    finally:
        asyncio.run(seed(DATA_DIR))
    resources = [r["resource_id"] for r in _catalog(client)["resources"]]
    assert resources[1] == "T02"
