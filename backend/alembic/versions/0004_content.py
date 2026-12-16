"""customer content and hero image

Revision ID: 0004_content
Revises: 0003_logo
Create Date: 2026-12-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004_content"
down_revision: Union[str, None] = "0003_logo"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "store_settings",
        sa.Column("content_json", sa.Text(), nullable=False, server_default=""),
    )
    op.add_column(
        "store_settings",
        sa.Column("hero_image", sa.Text(), nullable=False, server_default=""),
    )
    op.add_column(
        "store_settings",
        sa.Column("hero_image_version", sa.String(length=40), nullable=False, server_default=""),
    )


def downgrade() -> None:
    op.drop_column("store_settings", "hero_image_version")
    op.drop_column("store_settings", "hero_image")
    op.drop_column("store_settings", "content_json")
