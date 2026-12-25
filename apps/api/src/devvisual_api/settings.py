import os
import secrets
from dataclasses import dataclass, field


def _origins() -> tuple[str, ...]:
    raw = os.environ.get("DEVVISUAL_ALLOWED_ORIGINS", "")
    return tuple(origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip())


@dataclass(frozen=True)
class Settings:
    """Runtime configuration. Tests build it directly instead of using the environment."""

    # postgresql+psycopg://..., or memory:// for development and browser tests.
    # Without a value the API runs, but sharing answers 503.
    database_url: str | None = None
    # Only needed when the web app is served from another origin, such as Vercel.
    allowed_origins: tuple[str, ...] = ()
    # Keeps client addresses out of the database. Set it when running several processes.
    client_key: bytes = field(default_factory=lambda: secrets.token_bytes(32), repr=False)
    creates_per_hour: int = 20
    creates_per_hour_total: int = 1000
    reads_per_minute: int = 120

    @classmethod
    def from_environment(cls) -> "Settings":
        client_key = os.environ.get("DEVVISUAL_CLIENT_KEY")
        return cls(
            database_url=os.environ.get("DEVVISUAL_DATABASE_URL") or None,
            allowed_origins=_origins(),
            **({"client_key": client_key.encode()} if client_key else {}),
        )
