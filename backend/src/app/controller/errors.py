import logging
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from app.domain.errors import DomainError, InvalidQuestion, ModelFailure

logger = logging.getLogger(__name__)

STATUS_BY_ERROR: dict[type[DomainError], HTTPStatus] = {
    InvalidQuestion: HTTPStatus.UNPROCESSABLE_ENTITY,
    ModelFailure: HTTPStatus.SERVICE_UNAVAILABLE,
}


class ErrorResponse(BaseModel):
    code: str
    message: str


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(DomainError, _domain_error)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(HTTPException, _http_error)
    app.add_exception_handler(Exception, _unexpected_error)


def _envelope(status: HTTPStatus | int, code: str, message: str) -> JSONResponse:
    body = ErrorResponse(code=code, message=message)
    return JSONResponse(status_code=status, content=body.model_dump())


async def _domain_error(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, DomainError)
    status = next(
        (STATUS_BY_ERROR[kind] for kind in type(exc).__mro__ if kind in STATUS_BY_ERROR), None
    )
    if status is None:
        logger.error("Unmapped domain error %s on %s", exc.code, request.url.path)
        return _envelope(HTTPStatus.INTERNAL_SERVER_ERROR, "internal_error", "Internal error")
    if status >= HTTPStatus.INTERNAL_SERVER_ERROR:
        logger.warning("%s on %s: %s", exc.code, request.url.path, exc.message)
        return _envelope(status, exc.code, type(exc).message)
    return _envelope(status, exc.code, exc.message)


async def _validation_error(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, RequestValidationError)
    fields = sorted({".".join(str(part) for part in error["loc"]) for error in exc.errors()})
    message = f"Invalid request: {', '.join(fields)}" if fields else "Invalid request"
    return _envelope(HTTPStatus.UNPROCESSABLE_ENTITY, "validation_error", message)


async def _http_error(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, HTTPException)
    status = HTTPStatus(exc.status_code)
    code = status.phrase.lower().replace(" ", "_").replace("-", "_")
    return _envelope(status, code, status.phrase)


async def _unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unexpected error on %s", request.url.path, exc_info=exc)
    return _envelope(HTTPStatus.INTERNAL_SERVER_ERROR, "internal_error", "Internal error")
