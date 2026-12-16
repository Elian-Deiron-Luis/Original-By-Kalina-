"""logo settings

Revision ID: 0003_logo
Revises: 0002_wallpaper
Create Date: 2026-12-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_logo"
down_revision: Union[str, None] = "0002_wallpaper"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "store_settings",
        sa.Column("logo_data", sa.Text(), nullable=False, server_default=""),
    )
    op.add_column(
        "store_settings",
        sa.Column("logo_version", sa.String(length=40), nullable=False, server_default=""),
    )


def downgrade() -> None:
    op.drop_column("store_settings", "logo_version")
    op.drop_column("store_settings", "logo_data")
