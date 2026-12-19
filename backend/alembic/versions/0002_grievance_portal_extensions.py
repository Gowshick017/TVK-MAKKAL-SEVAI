"""Extend schema for citizen needs, complaints, voice, attachments, tracking, and audit logs

Revision ID: 0002_grievance_portal_extensions
Revises: 0001_initial_schema
Create Date: 2026-12-19
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_grievance_portal_extensions"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "categories",
        sa.Column("request_type", sa.String(length=24), nullable=False, server_default="complaint"),
    )
    op.add_column("categories", sa.Column("sub_types", sa.JSON(), nullable=True))
    op.create_index("ix_categories_request_type", "categories", ["request_type"], unique=False)

    op.create_table(
        "ticket_sequences",
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("last_sequence", sa.Integer(), nullable=False, server_default="0"),
        sa.PrimaryKeyConstraint("year"),
    )

    with op.batch_alter_table("complaints") as batch_op:
        batch_op.alter_column("citizen_id", existing_type=sa.Integer(), nullable=True)
        batch_op.add_column(
            sa.Column("request_type", sa.String(length=24), nullable=False, server_default="complaint")
        )
        batch_op.add_column(
            sa.Column("citizen_name", sa.String(length=120), nullable=False, server_default="")
        )
        batch_op.add_column(
            sa.Column("citizen_mobile", sa.String(length=20), nullable=False, server_default="")
        )
        batch_op.add_column(sa.Column("citizen_address", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("sub_type", sa.String(length=80), nullable=True))
        batch_op.add_column(sa.Column("manual_street_name", sa.String(length=180), nullable=True))
        batch_op.add_column(sa.Column("latitude", sa.Float(), nullable=True))
        batch_op.add_column(sa.Column("longitude", sa.Float(), nullable=True))
        batch_op.add_column(sa.Column("gps_accuracy_m", sa.Float(), nullable=True))
        batch_op.add_column(
            sa.Column("requires_location_review", sa.Boolean(), nullable=False, server_default=sa.false())
        )
        batch_op.add_column(sa.Column("voice_transcript", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("resolution_notes", sa.Text(), nullable=True))
        batch_op.create_index("ix_complaints_request_type", ["request_type"], unique=False)
        batch_op.create_index("ix_complaints_citizen_mobile", ["citizen_mobile"], unique=False)

    with op.batch_alter_table("complaint_status_history") as batch_op:
        batch_op.alter_column("changed_by_id", existing_type=sa.Integer(), nullable=True)
        batch_op.add_column(sa.Column("actor_name", sa.String(length=120), nullable=True))
        batch_op.add_column(
            sa.Column("is_internal", sa.Boolean(), nullable=False, server_default=sa.false())
        )

    op.create_table(
        "complaint_attachments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("uploaded_by_id", sa.Integer(), nullable=True),
        sa.Column("attachment_kind", sa.String(length=24), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_filename", sa.String(length=255), nullable=False),
        sa.Column("content_type", sa.String(length=120), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["uploaded_by_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("stored_filename"),
    )
    op.create_index("ix_complaint_attachments_complaint_id", "complaint_attachments", ["complaint_id"], unique=False)
    op.create_index("ix_complaint_attachments_uploaded_by_id", "complaint_attachments", ["uploaded_by_id"], unique=False)

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=True),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("entity_type", sa.String(length=64), nullable=False),
        sa.Column("entity_id", sa.String(length=64), nullable=False),
        sa.Column("details", sa.JSON(), nullable=True),
        sa.Column("ip_address", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_actor_id", "audit_logs", ["actor_id"], unique=False)
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"], unique=False)
    op.create_index("ix_audit_logs_entity_type", "audit_logs", ["entity_type"], unique=False)


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("complaint_attachments")

    with op.batch_alter_table("complaint_status_history") as batch_op:
        batch_op.drop_column("is_internal")
        batch_op.drop_column("actor_name")
        batch_op.alter_column("changed_by_id", existing_type=sa.Integer(), nullable=False)

    with op.batch_alter_table("complaints") as batch_op:
        batch_op.drop_index("ix_complaints_citizen_mobile")
        batch_op.drop_index("ix_complaints_request_type")
        batch_op.drop_column("resolution_notes")
        batch_op.drop_column("voice_transcript")
        batch_op.drop_column("requires_location_review")
        batch_op.drop_column("gps_accuracy_m")
        batch_op.drop_column("longitude")
        batch_op.drop_column("latitude")
        batch_op.drop_column("manual_street_name")
        batch_op.drop_column("sub_type")
        batch_op.drop_column("citizen_address")
        batch_op.drop_column("citizen_mobile")
        batch_op.drop_column("citizen_name")
        batch_op.drop_column("request_type")
        batch_op.alter_column("citizen_id", existing_type=sa.Integer(), nullable=False)

    op.drop_table("ticket_sequences")
    op.drop_index("ix_categories_request_type", table_name="categories")
    op.drop_column("categories", "sub_types")
    op.drop_column("categories", "request_type")
