"""Apply database migrations: ``python -m devvisual_api.migrate``."""

import sys
from pathlib import Path

from alembic import command
from alembic.config import Config

from devvisual_api.settings import Settings


def upgrade(url: str) -> None:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).parent / "migrations"))
    config.attributes["url"] = url
    command.upgrade(config, "head")


def main() -> int:
    url = Settings.from_environment().database_url
    if url is None or not url.startswith("postgresql"):
        print("DEVVISUAL_DATABASE_URL must be a PostgreSQL URL.", file=sys.stderr)
        return 2
    upgrade(url)
    print("Database is up to date.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
