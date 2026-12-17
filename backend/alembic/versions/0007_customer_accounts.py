"""customer accounts, email codes and sessions

Revision ID: 0007_customer_accounts
Revises: 0006_product_image_text
Create Date: 2026-12-17
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0007_customer_accounts"
down_revision: Union[str, None] = "0006_product_image_text"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "customer_accounts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(length=160), nullable=False),
        sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""),
        sa.Column("created_at", sa.String(length=40), nullable=False),
        sa.Column("updated_at", sa.String(length=40), nullable=False),
    )
    op.create_index(
        "ix_customer_accounts_email", "customer_accounts", ["email"], unique=True
    )

    op.create_table(
        "email_codes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(length=160), nullable=False),
        sa.Column("code_hash", sa.String(length=128), nullable=False),
        sa.Column("code_salt", sa.String(length=64), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("expires_at", sa.String(length=40), nullable=False),
        sa.Column("used_at", sa.String(length=40), nullable=False, server_default=""),
        sa.Column("request_ip", sa.String(length=60), nullable=False, server_default=""),
        sa.Column("created_at", sa.String(length=40), nullable=False),
    )
    op.create_index("ix_email_codes_email", "email_codes", ["email"])
    op.create_index("ix_email_codes_created_at", "email_codes", ["created_at"])

    op.create_table(
        "customer_sessions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(length=160), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.String(length=40), nullable=False),
        sa.Column("expires_at", sa.String(length=40), nullable=False),
    )
    op.create_index("ix_customer_sessions_email", "customer_sessions", ["email"])
    op.create_index(
        "ix_customer_sessions_token_hash",
        "customer_sessions",
        ["token_hash"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_table("customer_sessions")
    op.drop_table("email_codes")
    op.drop_table("customer_accounts")
