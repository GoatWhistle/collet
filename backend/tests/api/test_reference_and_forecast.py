from datetime import datetime

from fastapi.testclient import TestClient

from tests.api.conftest import DATA_DIR


def test_health(client: TestClient) -> None:
    assert client.get("/api/v1/health").json() == {"status": "ok"}


def test_catalog_comes_from_seeded_reference(client: TestClient) -> None:
    body = client.get("/api/v1/reference/catalog").json()
    assert {m["machine_id"] for m in body["machines"]} >= {"M01", "M02", "M03", "LOG01", "Q01"}
    assert any(o["operation_id"] == "OP60" for o in body["operations"])
    assert {n["norm_id"] for n in body["norms"]} >= {"N01", "U02", "U08", "U09", "U10"}
    assert any(r["precision_only"] for r in body["rules"])


def test_links_connect_known_tables(client: TestClient) -> None:
    body = client.get("/api/v1/reference/links").json()
    tables = {t["table_id"] for t in body["tables"]}
    assert all(link["source_table"] in tables for link in body["links"])
    assert all(link["target_table"] in tables for link in body["links"])


def test_model_is_trained_on_real_failures_and_checked_on_the_case(client: TestClient) -> None:
    body = client.get("/api/v1/forecast/model").json()
    metrics = body["metrics"]
    trained_until = datetime.fromisoformat(metrics["train_period"].split("/")[1])
    checked_from = datetime.fromisoformat(metrics["test_period"].split("/")[0])
    assert trained_until.year == 2004
    assert checked_from >= datetime.fromisoformat("2026-10-01T00:00:00+03:00")
    assert metrics["metric_name"] == "pr_auc"
    assert metrics["train_size"] > 30000
    assert metrics["test_positive"] > 0 and metrics["train_positive"] > 0
    assert 0 <= metrics["metric_value"] <= 1
    features = {w["feature"] for w in body["weights"]}
    assert features == {"level_last_log", "level_mean_12h_log"}


def test_day_ahead_forecast_is_checked_week_by_week(client: TestClient) -> None:
    day_ahead = client.get("/api/v1/forecast/model").json()["metrics"]["day_ahead"]
    assert (day_ahead["lead_h"], day_ahead["span_h"]) == (24, 24)
    assert len(day_ahead["folds"]) >= 2
    assert sum(f["test_size"] for f in day_ahead["folds"]) == day_ahead["test_size"]
    assert day_ahead["prevalence"] < day_ahead["permutation_p95"] < 1
    assert 0 <= day_ahead["schedule_pr_auc"] <= 1 and 0 <= day_ahead["pr_auc"] <= 1


def test_day_ahead_alarms_use_a_threshold_from_training_data(client: TestClient) -> None:
    day_ahead = client.get("/api/v1/forecast/model").json()["metrics"]["day_ahead"]
    assert all(0 < f["threshold"] < 1 for f in day_ahead["folds"])
    assert 0 < day_ahead["precision"] < 1 and 0 < day_ahead["recall"] < 1
    assert 0 < day_ahead["false_alarm_rate"] < 1
    assert 0 < day_ahead["failures_warned"] <= day_ahead["failures_total"]
    assert day_ahead["lead_h"] <= day_ahead["median_lead_h"] <= day_ahead["lead_h"] + 24


def test_readings_filter_by_machine(client: TestClient) -> None:
    body = client.get("/api/v1/forecast/readings", params={"machine": "M02"}).json()
    assert body["readings"]
    assert {r["machine_id"] for r in body["readings"]} == {"M02"}


def test_uploaded_rules_replace_the_shop_rules(client: TestClient) -> None:
    original = (DATA_DIR / "knowledge" / "feature_rules.csv").read_bytes()
    trimmed = b"\n".join(line for line in original.splitlines() if not line.startswith(b"FR04"))
    try:
        response = client.put(
            "/api/v1/reference/rules", files={"file": ("rules.csv", trimmed, "text/csv")}
        )
        assert response.status_code == 200, response.text
        assert "FR04" not in {r["rule_id"] for r in response.json()["rules"]}
        assert {"FR01", "FR06"} <= {r["rule_id"] for r in response.json()["rules"]}
    finally:
        restored = client.put(
            "/api/v1/reference/rules", files={"file": ("rules.csv", original, "text/csv")}
        )
        assert restored.status_code == 200, restored.text


def test_empty_rule_book_is_rejected(client: TestClient) -> None:
    response = client.put("/api/v1/reference/norms", files={"file": ("a04.docx", b"", "x")})
    assert response.status_code == 422
