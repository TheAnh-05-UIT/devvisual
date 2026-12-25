"""Create shared scenarios and request counters."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "shared_scenarios",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("lab", sa.String(64), nullable=False),
        sa.Column("source", sa.Text, nullable=False),
        sa.Column("commands", sa.ARRAY(sa.Text), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("octet_length(source) <= 65536", name="source_size"),
        sa.CheckConstraint("cardinality(commands) <= 20", name="command_count"),
    )
    op.create_index("ix_shared_scenarios_expires_at", "shared_scenarios", ["expires_at"])
    op.create_table(
        "request_counters",
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("window_start", sa.DateTime(timezone=True), primary_key=True),
        sa.Column("hits", sa.Integer, nullable=False),
    )
    op.create_index("ix_request_counters_window_start", "request_counters", ["window_start"])


def downgrade() -> None:
    op.drop_table("request_counters")
    op.drop_table("shared_scenarios")
