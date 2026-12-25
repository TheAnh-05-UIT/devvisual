"""Create and read shared scenarios."""

import re
import secrets
from datetime import timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field

from devvisual_api.limits import allow, client_identity
from devvisual_api.settings import Settings
from devvisual_api.store import Clock, Scenario, ScenarioStore

MAX_SOURCE_BYTES = 64 * 1024
MAX_COMMANDS = 20
MAX_COMMAND_LENGTH = 512
# JSON escapes can double the size of a file that is mostly line breaks and quotes.
MAX_BODY_BYTES = 2 * MAX_SOURCE_BYTES + 32 * 1024

_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _check_source(value: str) -> str:
    if len(value.encode("utf-8", "surrogatepass")) > MAX_SOURCE_BYTES:
        raise ValueError("source is larger than 64 KiB")
    if _CONTROL.search(value) or any("\ud800" <= char <= "\udfff" for char in value):
        raise ValueError("source has characters that are not text")
    return value


def _check_command(value: str) -> str:
    if _CONTROL.search(value) or "\n" in value or "\r" in value:
        raise ValueError("a command is one line of text")
    if any("\ud800" <= char <= "\udfff" for char in value):
        raise ValueError("a command is one line of text")
    return value


class ShareRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    lab: str = Field(pattern=r"^[a-z][a-z0-9-]{0,63}$")
    source: Annotated[str, Field(min_length=1), AfterValidator(_check_source)]
    commands: list[
        Annotated[
            str, Field(min_length=1, max_length=MAX_COMMAND_LENGTH), AfterValidator(_check_command)
        ]
    ] = Field(default_factory=list, max_length=MAX_COMMANDS)
    expires_in_days: Literal[1, 7, 30] = 7


class ShareCreated(BaseModel):
    id: str
    expires_at: AwareDatetime


class SharedScenario(BaseModel):
    lab: str
    source: str
    commands: list[str]
    expires_at: AwareDatetime


def error(status: int, code: str, message: str, **headers: str) -> HTTPException:
    return HTTPException(status, {"code": code, "message": message}, headers or None)


def sharing_router(store: ScenarioStore | None, settings: Settings, clock: Clock) -> APIRouter:
    router = APIRouter(prefix="/api/v1", tags=["sharing"])

    def require_store() -> ScenarioStore:
        if store is None:
            raise error(503, "sharing_unavailable", "Sharing is not configured on this server.")
        return store

    def limited(retry_after: int) -> HTTPException:
        return error(
            429,
            "rate_limited",
            "Too many requests. Try again later.",
            **{"Retry-After": str(retry_after)},
        )

    # The handlers are plain functions, so blocking database calls run in a thread.
    @router.post("/shared-scenarios", status_code=201, response_model=ShareCreated)
    def create_shared_scenario(
        payload: ShareRequest, request: Request, response: Response
    ) -> ShareCreated:
        active = require_store()
        now = clock()
        hour = now.replace(minute=0, second=0, microsecond=0)
        client = client_identity(
            request.client.host if request.client else None, settings.client_key, hour
        )
        if not allow(active, f"create:{client}", hour, settings.creates_per_hour) or not allow(
            active, "create:all", hour, settings.creates_per_hour_total
        ):
            raise limited(3600 - now.minute * 60 - now.second)
        active.purge(now)
        scenario = Scenario(
            id=secrets.token_urlsafe(16),
            lab=payload.lab,
            source=payload.source,
            commands=tuple(payload.commands),
            created_at=now,
            expires_at=now + timedelta(days=payload.expires_in_days),
        )
        active.add(scenario)
        response.headers["Cache-Control"] = "no-store"
        return ShareCreated(id=scenario.id, expires_at=scenario.expires_at)

    @router.get("/shared-scenarios/{scenario_id}", response_model=SharedScenario)
    def read_shared_scenario(
        scenario_id: str, request: Request, response: Response
    ) -> SharedScenario:
        active = require_store()
        now = clock()
        minute = now.replace(second=0, microsecond=0)
        client = client_identity(
            request.client.host if request.client else None, settings.client_key, minute
        )
        if not allow(active, f"read:{client}", minute, settings.reads_per_minute):
            raise limited(60 - now.second)
        scenario = (
            active.find(scenario_id, now)
            if re.fullmatch(r"[A-Za-z0-9_-]{22}", scenario_id)
            else None
        )
        if scenario is None:
            # Missing and expired look the same on purpose.
            raise error(404, "not_found", "This link does not exist or has expired.")
        response.headers["Cache-Control"] = "no-store"
        return SharedScenario(
            lab=scenario.lab,
            source=scenario.source,
            commands=list(scenario.commands),
            expires_at=scenario.expires_at,
        )

    return router
