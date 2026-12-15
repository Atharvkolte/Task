"""ensure task lists have a position column

Revision ID: 0004_task_list_position
Revises: 0003_user_todo_habits
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0004_task_list_position"
down_revision = "0003_user_todo_habits"
branch_labels = None
depends_on = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if "task_lists" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("task_lists")}
    if "position" not in columns:
        op.add_column(
            "task_lists",
            sa.Column("position", sa.Integer(), server_default="0", nullable=False),
        )


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if "task_lists" in inspector.get_table_names():
        columns = {column["name"] for column in inspector.get_columns("task_lists")}
        if "position" in columns:
            op.drop_column("task_lists", "position")
