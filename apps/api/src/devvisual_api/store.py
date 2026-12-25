"""Storage for shared scenarios and request counters."""

import threading
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol

from sqlalchemy import (
    ARRAY,
    Column,
    DateTime,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    delete,
    insert,
    select,
    text,
)
from sqlalchemy.dialects.postgresql import insert as postgres_insert
from sqlalchemy.engine import make_url

COUNTER_RETENTION = timedelta(hours=2)

Clock = Callable[[], datetime]

metadata = MetaData()

shared_scenarios = Table(
    "shared_scenarios",
    metadata,
    Column("id", String(32), primary_key=True),
    Column("lab", String(64), nullable=False),
    Column("source", Text, nullable=False),
    Column("commands", ARRAY(Text), nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False),
    Column("expires_at", DateTime(timezone=True), nullable=False, index=True),
)

request_counters = Table(
    "request_counters",
    metadata,
    Column("key", String(64), primary_key=True),
    Column("window_start", DateTime(timezone=True), primary_key=True, index=True),
    Column("hits", Integer, nullable=False),
)


@dataclass(frozen=True)
class Scenario:
    id: str
    lab: str
    source: str
    commands: tuple[str, ...]
    created_at: datetime
    expires_at: datetime


class ScenarioStore(Protocol):
    def ping(self) -> None:
        """Raise if the store cannot answer."""

    def add(self, scenario: Scenario) -> None: ...

    def find(self, scenario_id: str, now: datetime) -> Scenario | None:
        """Return the scenario unless it is missing or expired."""

    def count_hit(self, key: str, window_start: datetime) -> int:
        """Record one request and return the total in this window."""

    def purge(self, now: datetime) -> None:
        """Delete expired scenarios and old counters."""


class MemoryStore:
    """Keeps everything in the process. For development and browser tests."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._scenarios: dict[str, Scenario] = {}
        self._hits: dict[tuple[str, datetime], int] = {}

    def ping(self) -> None:
        return None

    def add(self, scenario: Scenario) -> None:
        with self._lock:
            self._scenarios[scenario.id] = scenario

    def find(self, scenario_id: str, now: datetime) -> Scenario | None:
        with self._lock:
            scenario = self._scenarios.get(scenario_id)
        return scenario if scenario and scenario.expires_at > now else None

    def count_hit(self, key: str, window_start: datetime) -> int:
        with self._lock:
            hits = self._hits.get((key, window_start), 0) + 1
            self._hits[key, window_start] = hits
            return hits

    def purge(self, now: datetime) -> None:
        with self._lock:
            self._scenarios = {k: s for k, s in self._scenarios.items() if s.expires_at > now}
            self._hits = {
                k: hits for k, hits in self._hits.items() if k[1] > now - COUNTER_RETENTION
            }


class PostgresStore:
    def __init__(self, url: str) -> None:
        # Keep options that the URL already sets, such as a search_path.
        options = str(make_url(url).query.get("options", ""))
        # hide_parameters keeps file content out of exceptions, and so out of logs.
        self._engine = create_engine(
            url,
            hide_parameters=True,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=5,
            pool_timeout=5,
            connect_args={
                "connect_timeout": 3,
                "options": f"{options} -c statement_timeout=5000".strip(),
            },
        )

    def ping(self) -> None:
        # Reading the table also proves that the migration ran.
        with self._engine.connect() as connection:
            connection.execute(select(shared_scenarios.c.id).limit(1))

    def add(self, scenario: Scenario) -> None:
        with self._engine.begin() as connection:
            connection.execute(
                insert(shared_scenarios).values(
                    id=scenario.id,
                    lab=scenario.lab,
                    source=scenario.source,
                    commands=list(scenario.commands),
                    created_at=scenario.created_at,
                    expires_at=scenario.expires_at,
                )
            )

    def find(self, scenario_id: str, now: datetime) -> Scenario | None:
        with self._engine.connect() as connection:
            row = connection.execute(
                select(shared_scenarios).where(
                    shared_scenarios.c.id == scenario_id, shared_scenarios.c.expires_at > now
                )
            ).one_or_none()
        if row is None:
            return None
        return Scenario(
            id=row.id,
            lab=row.lab,
            source=row.source,
            commands=tuple(row.commands),
            created_at=row.created_at,
            expires_at=row.expires_at,
        )

    def count_hit(self, key: str, window_start: datetime) -> int:
        statement = postgres_insert(request_counters).values(
            key=key, window_start=window_start, hits=1
        )
        with self._engine.begin() as connection:
            return connection.execute(
                statement.on_conflict_do_update(
                    index_elements=["key", "window_start"],
                    set_={"hits": request_counters.c.hits + 1},
                ).returning(request_counters.c.hits)
            ).scalar_one()

    def purge(self, now: datetime) -> None:
        with self._engine.begin() as connection:
            # Another process may already be purging. Skip instead of waiting.
            if not connection.execute(text("SELECT pg_try_advisory_xact_lock(7421)")).scalar():
                return
            connection.execute(delete(shared_scenarios).where(shared_scenarios.c.expires_at <= now))
            connection.execute(
                delete(request_counters).where(
                    request_counters.c.window_start <= now - COUNTER_RETENTION
                )
            )


def open_store(url: str | None) -> ScenarioStore | None:
    if url is None:
        return None
    if url == "memory://":
        return MemoryStore()
    return PostgresStore(url)
