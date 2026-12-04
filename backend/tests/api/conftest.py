import asyncio
import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.seed import seed
from app.settings import load_settings

DATA_DIR = Path(load_settings(os.environ).data_dir)


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    asyncio.run(seed(DATA_DIR))
    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def demo_runs(client: TestClient) -> dict[str, str]:
    runs = {}
    for part in ("np-01", "np-02", "np-03", "np-04"):
        response = client.post(f"/api/v1/runs/demo/{part}", json={"availability": {}})
        assert response.status_code == 201, response.text
        runs[part] = response.json()["run_id"]
    return runs
