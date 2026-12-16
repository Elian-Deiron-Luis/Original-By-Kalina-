"""wallpaper settings

Revision ID: 0002_wallpaper
Revises: 0001_initial
Create Date: 2026-12-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_wallpaper"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "store_settings",
        sa.Column("wallpaper_type", sa.String(length=10), nullable=False, server_default=""),
    )
    op.add_column(
        "store_settings",
        sa.Column("wallpaper_data", sa.Text(), nullable=False, server_default=""),
    )
    op.add_column(
        "store_settings",
        sa.Column("wallpaper_version", sa.String(length=40), nullable=False, server_default=""),
    )


def downgrade() -> None:
    op.drop_column("store_settings", "wallpaper_version")
    op.drop_column("store_settings", "wallpaper_data")
    op.drop_column("store_settings", "wallpaper_type")
