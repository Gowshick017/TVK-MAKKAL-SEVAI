"""Add data_sources table and provenance columns on geographical entities

Revision ID: 0004_data_sources_and_provenance
Revises: 0003_needs_complaints_voice_ai
Create Date: 2026-12-19
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004_data_sources_and_provenance"
down_revision: Union[str, None] = "0003_needs_complaints_voice_ai"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "data_sources",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("source_url", sa.String(length=500), nullable=False),
        sa.Column("license_name", sa.String(length=120), nullable=False),
        sa.Column("license_url", sa.String(length=500), nullable=True),
        sa.Column("attribution_text", sa.String(length=500), nullable=True),
        sa.Column("last_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )

    for tbl in ("local_bodies", "wards", "villages", "streets"):
        with op.batch_alter_table(tbl) as batch_op:
            batch_op.add_column(sa.Column("source_id", sa.Integer(), nullable=True))
            batch_op.add_column(sa.Column("external_id", sa.String(length=120), nullable=True))
            batch_op.add_column(sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True))
            batch_op.create_foreign_key(
                f"fk_{tbl}_source_id", "data_sources", ["source_id"], ["id"], ondelete="SET NULL"
            )
            batch_op.create_index(f"ix_{tbl}_source_id", ["source_id"], unique=False)
            batch_op.create_index(f"ix_{tbl}_external_id", ["external_id"], unique=False)

    with op.batch_alter_table("wards") as batch_op:
        batch_op.add_column(sa.Column("boundary_geojson", sa.JSON(), nullable=True))

    with op.batch_alter_table("streets") as batch_op:
        batch_op.add_column(sa.Column("locality_name", sa.String(length=180), nullable=True))
        batch_op.add_column(sa.Column("latitude", sa.Float(), nullable=True))
        batch_op.add_column(sa.Column("longitude", sa.Float(), nullable=True))
        batch_op.add_column(
            sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.true())
        )
        batch_op.create_index("ix_streets_is_verified", ["is_verified"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("streets") as batch_op:
        batch_op.drop_index("ix_streets_is_verified")
        batch_op.drop_column("is_verified")
        batch_op.drop_column("longitude")
        batch_op.drop_column("latitude")
        batch_op.drop_column("locality_name")

    with op.batch_alter_table("wards") as batch_op:
        batch_op.drop_column("boundary_geojson")

    for tbl in ("streets", "villages", "wards", "local_bodies"):
        with op.batch_alter_table(tbl) as batch_op:
            batch_op.drop_index(f"ix_{tbl}_external_id")
            batch_op.drop_index(f"ix_{tbl}_source_id")
            batch_op.drop_constraint(f"fk_{tbl}_source_id", type_="foreignkey")
            batch_op.drop_column("verified_at")
            batch_op.drop_column("external_id")
            batch_op.drop_column("source_id")

    op.drop_table("data_sources")
