from collections.abc import Iterator
from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from tests.api.conftest import DATA_DIR

TELEMETRY = DATA_DIR / "vibration" / "telemetry"
NEW_INSERTS = "MAHO-500-(09-2) новые пластины"


@pytest.fixture(scope="module")
def vibration_client() -> Iterator[TestClient]:
    with TestClient(create_app()) as client:
        yield client


def test_recordings_list_the_telemetry_folder(vibration_client: TestClient) -> None:
    names = vibration_client.get("/api/v1/vibration/recordings").json()["names"]
    assert set(names) == {p.stem for p in TELEMETRY.glob("*.dat")}


def test_velocity_series_holds_rms_peak_and_crest(vibration_client: TestClient) -> None:
    body = vibration_client.get(f"/api/v1/vibration/recordings/{quote(NEW_INSERTS)}").json()
    assert body["sample_rate_hz"] == pytest.approx(20000)
    assert body["band_hz"] == [10.0, 1000.0]
    assert len(body["channels"]) == 2
    for channel in body["channels"]:
        assert channel["peak_mm_s"] >= channel["rms_mm_s"] > 0
        assert channel["crest"] == pytest.approx(
            channel["peak_mm_s"] / channel["rms_mm_s"], rel=1e-2
        )
        assert channel["zone"] in {"A", "B", "C", "D"}
        times = [p["time_s"] for p in channel["points"]]
        assert times == sorted(times) and times[-1] <= body["duration_s"]
        assert all(p["peak_mm_s"] >= p["rms_mm_s"] for p in channel["points"])


def test_uploaded_file_is_analysed_like_a_stored_one(vibration_client: TestClient) -> None:
    data = (TELEMETRY / f"{NEW_INSERTS}.dat").read_bytes()
    uploaded = vibration_client.post(
        "/api/v1/vibration/analyze", files={"file": ("new.dat", data)}
    ).json()
    stored = vibration_client.get(f"/api/v1/vibration/recordings/{quote(NEW_INSERTS)}").json()
    assert uploaded["channels"] == stored["channels"]


def test_unknown_recording_and_broken_file_are_rejected(vibration_client: TestClient) -> None:
    missing = vibration_client.get("/api/v1/vibration/recordings/absent")
    assert missing.status_code == 404
    assert missing.json()["code"] == "recording_not_found"
    broken = vibration_client.post(
        "/api/v1/vibration/analyze", files={"file": ("x.dat", b"not a recording")}
    )
    assert broken.status_code == 422
    assert broken.json()["code"] == "invalid_vibration_file"
