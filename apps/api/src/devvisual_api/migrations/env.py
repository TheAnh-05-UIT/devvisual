from alembic import context
from sqlalchemy import create_engine, pool, text

from devvisual_api.store import metadata

engine = create_engine(
    context.config.attributes["url"], hide_parameters=True, poolclass=pool.NullPool
)
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=metadata)
    with context.begin_transaction():
        # Two containers may start at once. The second waits, then finds nothing to do.
        connection.execute(text("SELECT pg_advisory_xact_lock(7420)"))
        context.run_migrations()
