"""add asset loan dates

Revision ID: c4a1f4e4c3b8
Revises: bd28629b42b6
Create Date: 2026-09-22
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c4a1f4e4c3b8"
down_revision: Union[str, Sequence[str], None] = "bd28629b42b6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("assets", sa.Column("loan_start_date", sa.DateTime(), nullable=True))
    op.add_column("assets", sa.Column("loan_due_date", sa.DateTime(), nullable=True))


def downgrade() -> None:
    op.drop_column("assets", "loan_due_date")
    op.drop_column("assets", "loan_start_date")
