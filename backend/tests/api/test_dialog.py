from typing import Any

from fastapi.testclient import TestClient

from tests.api.conftest import DATA_DIR

DEFENSE = DATA_DIR / "defense" / "np-k"
type Report = dict[str, Any]


def _say(client: TestClient, run_id: str, text: str) -> dict[str, Any]:
    response = client.post(f"/api/v1/runs/{run_id}/messages", json={"text": text})
    assert response.status_code == 201, response.text
    body: dict[str, Any] = response.json()
    return body


def _report(client: TestClient, run_id: str) -> Report:
    report: Report = client.get(f"/api/v1/runs/{run_id}").json()
    return report


def _route(report: Report) -> dict[str, str]:
    return {s["operation_id"]: s["machine_id"] for s in report["steps"] if s["kind"] != "transport"}


def _defense_change(client: TestClient, mode: str) -> str:
    folder = DEFENSE / "initial"

    def content(pattern: str) -> bytes:
        return next(folder.rglob(pattern)).read_bytes()

    files = {
        "step": ("part.step", content("*.step"), "application/octet-stream"),
        "requirements": ("req.csv", content("*_Требования.csv"), "text/csv"),
        "task": ("task.docx", content("*_Задание.docx"), "application/octet-stream"),
        "readings": ("a10_01.csv", content("*A10_01*.csv"), "text/csv"),
        "availability": (
            "a10_03.csv",
            next((DEFENSE / "condition-change").glob("*.csv")).read_bytes(),
            "text/csv",
        ),
    }
    response = client.post("/api/v1/runs", files=files, data={"mode": mode})
    assert response.status_code == 201, response.text
    run_id: str = response.json()["run_id"]
    return run_id


def test_message_pins_operation_and_keeps_history(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    base = demo_runs["np-01"]
    turn = _say(client, base, "OP40 на M03")
    assert turn["run_id"] != base
    agent = turn["messages"][1]
    assert agent["role"] == "agent" and agent["payload"]["result_run_id"] == turn["run_id"]
    assert {"operation_id": "OP40", "before": "M01", "after": "M03", "change": "reassigned"} in (
        agent["payload"]["changes"]
    )
    report = _report(client, turn["run_id"])
    assert report["parent_run_id"] == base and _route(report)["OP40"] == "M03"
    assert any(d["directive"]["kind"] == "pin_machine" for d in report["directives"])
    assert "OP15" in [s["operation_id"] for s in report["steps"]]
    later = _say(client, turn["run_id"], "почему OP40?")
    assert later["run_id"] == turn["run_id"] and "M03" in later["messages"][1]["body"]
    thread = client.get(f"/api/v1/runs/{turn['run_id']}/messages").json()["messages"]
    assert [m["role"] for m in thread[-4:]] == ["engineer", "agent", "engineer", "agent"]


def test_verifier_rejects_skipping_a_prerequisite(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    turn = _say(client, demo_runs["np-02"], "убери OP50")
    outcome = turn["messages"][1]["payload"]["outcomes"][0]
    assert outcome["status"] == "rejected" and "OP60_requires_OP50" in outcome["reason"]
    assert turn["messages"][1]["payload"]["result_run_id"] is None


def test_verifier_rejects_an_impossible_order(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    turn = _say(client, demo_runs["np-02"], "OP60 до OP50")
    assert turn["messages"][1]["payload"]["outcomes"][0]["status"] == "rejected"


def test_pin_to_unsuitable_machine_is_explained(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    turn = _say(client, demo_runs["np-03"], "OP30 на M03")
    outcome = turn["messages"][1]["payload"]["outcomes"][0]
    assert outcome["status"] == "rejected"
    assert outcome["reason"] == "machine_not_listed_for_operation_in_A05_02"


def test_skipping_deburring_is_applied(client: TestClient, demo_runs: dict[str, str]) -> None:
    turn = _say(client, demo_runs["np-03"], "снятие заусенцев не нужно")
    report = _report(client, turn["run_id"])
    assert "OP75" not in _route(report)
    assert report["status"] == "completed"


def test_unclear_message_asks_back(client: TestClient, demo_runs: dict[str, str]) -> None:
    turn = _say(client, demo_runs["np-03"], "перенеси сверление на M03")
    payload = turn["messages"][1]["payload"]
    assert payload["result_run_id"] is None
    assert payload["suggestions"] == ["OP40 на M03", "OP50 на M03"]


def test_high_risk_without_alternative_waits_for_the_engineer(client: TestClient) -> None:
    run_id = _defense_change(client, "interactive")
    report = _report(client, run_id)
    assert report["status"] == "awaiting_decision"
    decision = next(d for d in report["decisions"] if d["decision_id"] == "risk:M02")
    assert decision["chosen"] is None and decision["blocking"]
    assert client.get(f"/api/v1/runs/{run_id}/documents").json()["documents"] == []
    missing = client.post(
        f"/api/v1/runs/{run_id}/decisions", json={"decision_id": "risk:M09", "option_id": "x"}
    )
    assert missing.status_code == 404 and missing.json()["code"] == "decision_not_found"
    answer = client.post(
        f"/api/v1/runs/{run_id}/decisions", json={"decision_id": "risk:M02", "option_id": "hold"}
    )
    assert answer.status_code == 200, answer.text
    after = _report(client, run_id)
    assert after["status"] == "completed"
    assert {"OP10", "OP20", "OP30"} <= {b["operation_id"] for b in after["blocked"]}
    assert all(s["machine_id"] not in {"M01", "M02"} for s in after["steps"])
    kinds = {d["kind"] for d in client.get(f"/api/v1/runs/{run_id}/documents").json()["documents"]}
    assert "route_card" in kinds


def test_auto_mode_takes_the_recommended_option(client: TestClient) -> None:
    report = _report(client, _defense_change(client, "auto"))
    assert report["status"] == "completed"
    decision = next(d for d in report["decisions"] if d["decision_id"] == "risk:M02")
    assert decision["chosen"] == "accept" and decision["chosen_by"] == "default"
    assert "high_risk_no_alternative" in {q["topic"] for q in report["questions"]}
    assert _route(report)["OP30"] == "M02"


def test_rerun_keeps_engineer_directives(client: TestClient, demo_runs: dict[str, str]) -> None:
    turn = _say(client, demo_runs["np-04"], "OP40 на M03")
    response = client.post(
        f"/api/v1/runs/{turn['run_id']}/rerun", json={"availability": {"M01": False}}
    )
    report = _report(client, response.json()["run_id"])
    assert _route(report)["OP40"] == "M03" and _route(report)["OP30"] == "M02"


def test_unknown_run_has_no_thread(client: TestClient) -> None:
    assert client.get("/api/v1/runs/run-missing/messages").status_code == 404
    response = client.post("/api/v1/runs/run-missing/messages", json={"text": "OP40 на M03"})
    assert response.status_code == 404


def test_question_about_the_route_gets_an_overview(
    client: TestClient, demo_runs: dict[str, str]
) -> None:
    turn = _say(client, demo_runs["np-01"], "что тут происходит обьясни")
    answer = turn["messages"][1]
    assert answer["body"].startswith("Маршрут из ")
    assert "Не понял" not in answer["body"]
    assert answer["payload"]["result_run_id"] is None


def test_unclear_message_offers_examples(client: TestClient, demo_runs: dict[str, str]) -> None:
    turn = _say(client, demo_runs["np-02"], "абракадабра")
    payload = turn["messages"][1]["payload"]
    assert payload["result_run_id"] is None
    assert payload["suggestions"][0] == "Объясни маршрут"
    assert len(payload["suggestions"]) == 3
