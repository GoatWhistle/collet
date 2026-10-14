import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.controller.errors import register_error_handlers
from app.domain.errors import DecisionFailure, DomainError, InvalidQuestion


class Payload(BaseModel):
    count: int


def build_client(error: Exception) -> TestClient:
    app = FastAPI()
    register_error_handlers(app)

    @app.get("/fail")
    async def fail() -> None:
        raise error

    @app.post("/echo")
    async def echo(payload: Payload) -> Payload:
        return payload

    return TestClient(app, raise_server_exceptions=False)


@pytest.mark.parametrize(
    ("error", "status", "body"),
    [
        (
            InvalidQuestion("Choice question needs at least two options"),
            422,
            {"code": "invalid_question", "message": "Choice question needs at least two options"},
        ),
        (
            DecisionFailure("Decision model failed: HTTP 500 token=secret"),
            503,
            {"code": "decision_failure", "message": "Decision model failed"},
        ),
        (DomainError("unmapped"), 500, {"code": "internal_error", "message": "Internal error"}),
        (RuntimeError("boom"), 500, {"code": "internal_error", "message": "Internal error"}),
    ],
)
def test_failures_use_error_envelope(error: Exception, status: int, body: dict[str, str]) -> None:
    response = build_client(error).get("/fail")

    assert response.status_code == status
    assert response.json() == body


def test_validation_error_names_fields() -> None:
    response = build_client(RuntimeError()).post("/echo", json={"count": "many"})

    assert response.status_code == 422
    assert response.json() == {
        "code": "validation_error",
        "message": "Invalid request: body.count",
    }


def test_unknown_route_uses_error_envelope() -> None:
    response = build_client(RuntimeError()).get("/missing")

    assert response.status_code == 404
    assert response.json() == {"code": "not_found", "message": "Not Found"}
