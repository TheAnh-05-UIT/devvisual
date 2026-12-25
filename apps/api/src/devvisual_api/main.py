import logging
import time
from datetime import UTC, datetime

from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from devvisual_api.limits import BodyLimitMiddleware
from devvisual_api.settings import Settings
from devvisual_api.sharing import MAX_BODY_BYTES, sharing_router
from devvisual_api.store import Clock, ScenarioStore, open_store

logger = logging.getLogger("devvisual_api")


class HealthResponse(BaseModel):
    status: str


class ReadinessResponse(BaseModel):
    status: str
    database: str


class RequestLogMiddleware:
    """Log the route template, never the path, query, body or client address.

    A share ID gives access to a file, so it must not reach the logs either.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        started = time.perf_counter()
        status = 500

        async def record(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, record)
        finally:
            route = getattr(scope.get("route"), "path", "unmatched")
            logger.info(
                "%s %s %d %.0fms",
                scope["method"],
                route,
                status,
                (time.perf_counter() - started) * 1000,
            )


def health_router(store: ScenarioStore | None) -> APIRouter:
    router = APIRouter(prefix="/api/v1", tags=["health"])

    @router.get("/health", response_model=HealthResponse)
    def get_health() -> HealthResponse:
        """Report that the process answers."""
        return HealthResponse(status="ok")

    @router.get("/health/ready", response_model=ReadinessResponse)
    def get_readiness() -> ReadinessResponse | JSONResponse:
        """Report whether the database answers too."""
        database = "ok"
        if store is None:
            database = "not_configured"
        else:
            try:
                store.ping()
            except SQLAlchemyError as failure:
                logger.warning("database check failed: %s", type(failure).__name__)
                database = "unreachable"
        if database == "ok":
            return ReadinessResponse(status="ok", database=database)
        return JSONResponse({"status": "unavailable", "database": database}, status_code=503)

    return router


async def _http_error(_request: Request, failure: Exception) -> JSONResponse:
    assert isinstance(failure, HTTPException)
    return JSONResponse(failure.detail, failure.status_code, failure.headers)


async def _invalid_request(_request: Request, failure: Exception) -> JSONResponse:
    assert isinstance(failure, RequestValidationError)
    # The default handler echoes the rejected input. Return only where and why.
    fields = [
        {"field": ".".join(str(part) for part in item["loc"][1:3]), "reason": item["type"]}
        for item in failure.errors()[:10]
    ]
    return JSONResponse(
        {"code": "invalid_request", "message": "The request is not valid.", "fields": fields},
        status_code=422,
    )


async def _database_error(_request: Request, failure: Exception) -> JSONResponse:
    logger.error("database error: %s", type(failure).__name__)
    return JSONResponse(
        {"code": "sharing_unavailable", "message": "Sharing is temporarily unavailable."},
        status_code=503,
    )


def create_app(
    settings: Settings | None = None,
    store: ScenarioStore | None = None,
    clock: Clock = lambda: datetime.now(UTC),
) -> FastAPI:
    settings = settings or Settings.from_environment()
    store = store or open_store(settings.database_url)
    application = FastAPI(
        title="DevVisual API",
        description="Stores the scenarios that learners choose to share.",
        version="0.2.0",
        docs_url=None,
        redoc_url=None,
    )
    application.include_router(health_router(store))
    application.include_router(sharing_router(store, settings, clock))
    application.add_exception_handler(HTTPException, _http_error)
    application.add_exception_handler(RequestValidationError, _invalid_request)
    application.add_exception_handler(SQLAlchemyError, _database_error)
    application.add_middleware(BodyLimitMiddleware, max_bytes=MAX_BODY_BYTES)
    if settings.allowed_origins:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.allowed_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["Content-Type"],
        )
    application.add_middleware(RequestLogMiddleware)
    return application


def _configure_logging() -> None:
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False


def run_app() -> FastAPI:
    """Entry point for uvicorn: ``uvicorn --factory devvisual_api.main:run_app``."""
    _configure_logging()
    return create_app()


app = create_app()
