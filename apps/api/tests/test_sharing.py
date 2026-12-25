import logging
import os
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import OperationalError

from devvisual_api.main import create_app
from devvisual_api.migrate import upgrade
from devvisual_api.settings import Settings
from devvisual_api.store import MemoryStore, PostgresStore, ScenarioStore

SECRET = "hunter2-do-not-log"
SOURCE = f"services:\n  web:\n    image: nginx\n    environment:\n      PASSWORD: {SECRET}\n"
SCENARIOS = "/api/v1/shared-scenarios"
# A disposable, empty database. The test creates and drops its own schema in it.
POSTGRES_URL = os.environ.get("DEVVISUAL_TEST_DATABASE_URL")


class Clock:
    def __init__(self) -> None:
        self.now = datetime(2030, 1, 1, 12, 0, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.now


def body(**changes: object) -> dict[str, object]:
    return {
        "lab": "docker-compose",
        "source": SOURCE,
        "commands": ["docker compose up -d", "docker compose stop web"],
        "expires_in_days": 7,
        **changes,
    }


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture(params=["memory", "postgres"])
def store(request: pytest.FixtureRequest) -> Iterator[ScenarioStore]:
    if request.param == "memory":
        yield MemoryStore()
        return
    if not POSTGRES_URL:
        pytest.skip("DEVVISUAL_TEST_DATABASE_URL is not set")
    schema = f"devvisual_test_{os.getpid()}"
    admin = create_engine(POSTGRES_URL)
    with admin.begin() as connection:
        connection.execute(text(f"CREATE SCHEMA {schema}"))
    try:
        url = f"{POSTGRES_URL}?options=-csearch_path%3D{schema}"
        upgrade(url)
        upgrade(url)
        postgres = PostgresStore(url)
        yield postgres
        postgres._engine.dispose()
    finally:
        with admin.begin() as connection:
            connection.execute(text(f"DROP SCHEMA {schema} CASCADE"))
        admin.dispose()


def client_for(store: ScenarioStore, clock: Clock, **settings: int) -> TestClient:
    return TestClient(create_app(Settings(**settings), store, clock))


def test_shares_and_reads_a_scenario(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock)
    created = client.post(SCENARIOS, json=body())
    assert created.status_code == 201
    share = created.json()
    assert len(share["id"]) == 22
    assert datetime.fromisoformat(share["expires_at"]) == clock.now + timedelta(days=7)

    read = client.get(f"{SCENARIOS}/{share['id']}")
    assert read.status_code == 200
    assert read.headers["cache-control"] == "no-store"
    assert read.json() == {
        "lab": "docker-compose",
        "source": SOURCE,
        "commands": ["docker compose up -d", "docker compose stop web"],
        "expires_at": share["expires_at"],
    }


def test_ids_differ_for_the_same_file(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock)
    ids = {client.post(SCENARIOS, json=body()).json()["id"] for _ in range(5)}
    assert len(ids) == 5


def test_expired_and_unknown_links_look_the_same(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock)
    share_id = client.post(SCENARIOS, json=body(expires_in_days=1)).json()["id"]
    clock.now += timedelta(days=1)
    expired = client.get(f"{SCENARIOS}/{share_id}")
    unknown = client.get(f"{SCENARIOS}/{'A' * 22}")
    assert expired.status_code == unknown.status_code == 404
    assert expired.json() == unknown.json()
    assert client.get(f"{SCENARIOS}/short").status_code == 404


def test_creating_a_link_deletes_expired_ones(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock)
    share_id = client.post(SCENARIOS, json=body(expires_in_days=1)).json()["id"]
    created_at = clock.now
    clock.now += timedelta(days=2)
    client.post(SCENARIOS, json=body())
    # Ask for the past: only a deleted row is missing there.
    assert store.find(share_id, created_at) is None


def test_limits_how_often_one_client_creates_and_reads(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock, creates_per_hour=2, reads_per_minute=2)
    share_id = client.post(SCENARIOS, json=body()).json()["id"]
    assert client.post(SCENARIOS, json=body()).status_code == 201
    refused = client.post(SCENARIOS, json=body())
    assert refused.status_code == 429
    assert refused.headers["retry-after"] == "3600"
    reads = [client.get(f"{SCENARIOS}/{share_id}").status_code for _ in range(3)]
    assert reads == [200, 200, 429]
    clock.now += timedelta(hours=1)
    assert client.post(SCENARIOS, json=body()).status_code == 201


def test_limits_all_clients_together(clock: Clock) -> None:
    client = client_for(MemoryStore(), clock, creates_per_hour_total=1)
    assert client.post(SCENARIOS, json=body()).status_code == 201
    assert client.post(SCENARIOS, json=body()).status_code == 429


@pytest.mark.parametrize(
    "changes",
    [
        {"lab": "../etc"},
        {"source": ""},
        {"source": "x" * (64 * 1024 + 1)},
        {"source": "é" * (33 * 1024)},
        {"source": "a\x00b"},
        {"source": 5},
        {"commands": ["x"] * 21},
        {"commands": ["x" * 513]},
        {"commands": ["one\ntwo"]},
        {"commands": "docker compose up"},
        {"expires_in_days": 365},
        {"owner": "me"},
    ],
)
def test_rejects_invalid_requests_without_echoing_them(
    changes: dict[str, object], clock: Clock
) -> None:
    response = client_for(MemoryStore(), clock).post(SCENARIOS, json=body(**changes))
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_request"
    assert SECRET not in response.text
    assert "one" not in response.text


def test_accepts_the_largest_file(store: ScenarioStore, clock: Clock) -> None:
    client = client_for(store, clock)
    source = ("#" * 63 + "\n") * 1024
    share_id = client.post(SCENARIOS, json=body(source=source)).json()["id"]
    assert client.get(f"{SCENARIOS}/{share_id}").json()["source"] == source


def test_refuses_a_large_body_with_or_without_a_length(clock: Clock) -> None:
    client = client_for(MemoryStore(), clock)
    assert client.post(SCENARIOS, content=b"x" * 200_000).status_code == 413
    chunks = (b"x" * 10_000 for _ in range(20))
    assert client.post(SCENARIOS, content=chunks).status_code == 413


def test_logs_neither_content_nor_share_ids(clock: Clock, caplog: pytest.LogCaptureFixture) -> None:
    client = client_for(MemoryStore(), clock)
    with caplog.at_level(logging.DEBUG, logger="devvisual_api"):
        share_id = client.post(SCENARIOS, json=body()).json()["id"]
        client.get(f"{SCENARIOS}/{share_id}?q={SECRET}")
        client.get(f"/{SECRET}")
    assert "POST /api/v1/shared-scenarios 201" in caplog.text
    assert "GET /api/v1/shared-scenarios/{scenario_id} 200" in caplog.text
    assert share_id not in caplog.text
    assert SECRET not in caplog.text


def test_a_broken_database_is_reported_without_details(
    clock: Clock, caplog: pytest.LogCaptureFixture
) -> None:
    class Broken(MemoryStore):
        def ping(self) -> None:
            raise OperationalError(f"SELECT {SECRET}", {}, Exception(SECRET))

        def count_hit(self, key: str, window_start: datetime) -> int:
            raise OperationalError(f"SELECT {SECRET}", {}, Exception(SECRET))

    client = client_for(Broken(), clock)
    with caplog.at_level(logging.DEBUG, logger="devvisual_api"):
        assert client.get("/api/v1/health").status_code == 200
        ready = client.get("/api/v1/health/ready")
        shared = client.post(SCENARIOS, json=body())
    assert (ready.status_code, ready.json()["database"]) == (503, "unreachable")
    assert (shared.status_code, shared.json()["code"]) == (503, "sharing_unavailable")
    assert SECRET not in caplog.text + ready.text + shared.text


def test_runs_without_a_database(clock: Clock) -> None:
    client = TestClient(create_app(Settings(), None, clock))
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/health/ready").json()["database"] == "not_configured"
    assert client.post(SCENARIOS, json=body()).status_code == 503


def test_allows_only_configured_origins(clock: Clock) -> None:
    settings = Settings(allowed_origins=("https://web.example",))
    client = TestClient(create_app(settings, MemoryStore(), clock))
    good = client.get("/api/v1/health", headers={"Origin": "https://web.example"})
    bad = client.get("/api/v1/health", headers={"Origin": "https://other.example"})
    assert good.headers["access-control-allow-origin"] == "https://web.example"
    assert "access-control-allow-origin" not in bad.headers


def test_readiness_checks_the_store(store: ScenarioStore, clock: Clock) -> None:
    assert client_for(store, clock).get("/api/v1/health/ready").json() == {
        "status": "ok",
        "database": "ok",
    }
    if isinstance(store, PostgresStore):
        columns = inspect(store._engine).get_columns("shared_scenarios")
        assert {column["name"] for column in columns} >= {"id", "source", "expires_at"}
