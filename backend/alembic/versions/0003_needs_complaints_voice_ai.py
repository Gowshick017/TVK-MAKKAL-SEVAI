"""Add Needs, Complaint, and AI Voice fields to complaints table

Revision ID: 0003_needs_complaints_voice_ai
Revises: 0002_grievance_portal_extensions
Create Date: 2026-12-19
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_needs_complaints_voice_ai"
down_revision: Union[str, None] = "0002_grievance_portal_extensions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("complaints") as batch_op:
        batch_op.add_column(sa.Column("area_locality", sa.String(length=180), nullable=True))
        batch_op.add_column(sa.Column("need_type", sa.String(length=64), nullable=True))
        batch_op.add_column(sa.Column("required_assistance", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("incident_date", sa.Date(), nullable=True))
        batch_op.add_column(sa.Column("department_against", sa.String(length=160), nullable=True))
        batch_op.add_column(sa.Column("previous_complaint_number", sa.String(length=32), nullable=True))
        batch_op.add_column(sa.Column("ai_transcript", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("ai_detected_language", sa.String(length=16), nullable=True))
        batch_op.add_column(sa.Column("ai_classification", sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column("ai_status", sa.String(length=24), nullable=True))
        batch_op.add_column(
            sa.Column("consent_confirmed", sa.Boolean(), nullable=False, server_default=sa.false())
        )


def downgrade() -> None:
    with op.batch_alter_table("complaints") as batch_op:
        batch_op.drop_column("consent_confirmed")
        batch_op.drop_column("ai_status")
        batch_op.drop_column("ai_classification")
        batch_op.drop_column("ai_detected_language")
        batch_op.drop_column("ai_transcript")
        batch_op.drop_column("previous_complaint_number")
        batch_op.drop_column("department_against")
        batch_op.drop_column("incident_date")
        batch_op.drop_column("required_assistance")
        batch_op.drop_column("need_type")
        batch_op.drop_column("area_locality")
