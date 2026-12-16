"""customer order payment and delivery details

Revision ID: 0005_customer_orders
Revises: 0004_content
Create Date: 2026-12-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005_customer_orders"
down_revision: Union[str, None] = "0004_content"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "orders",
        sa.Column("payment", sa.String(length=10), nullable=False, server_default=""),
    )
    op.add_column(
        "orders",
        sa.Column("meet_at", sa.String(length=20), nullable=False, server_default=""),
    )
    op.add_column(
        "orders",
        sa.Column("meet_place", sa.String(length=120), nullable=False, server_default=""),
    )
    op.add_column(
        "orders",
        sa.Column("deliver_at", sa.String(length=20), nullable=False, server_default=""),
    )


def downgrade() -> None:
    op.drop_column("orders", "deliver_at")
    op.drop_column("orders", "meet_place")
    op.drop_column("orders", "meet_at")
    op.drop_column("orders", "payment")
