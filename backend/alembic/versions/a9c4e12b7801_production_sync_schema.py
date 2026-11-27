"""production_sync_schema

Revision ID: a9c4e12b7801
Revises: 74389b4d9591
Create Date: 2026-11-27 14:35:00.000000

Idempotently syncs Alembic schema with assigned_projects, topics capstone config,
assessment audit JSON columns, and two-stage proctored project verification columns.
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "a9c4e12b7801"
down_revision: Union[str, Sequence[str], None] = "74389b4d9591"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(inspector, name: str) -> bool:
    return name in inspector.get_table_names()


def _has_col(inspector, table: str, col: str) -> bool:
    return any(c["name"] == col for c in inspector.get_columns(table))


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if _has_table(inspector, "topics"):
        for col_name, col in [
            ("total_days", sa.Column("total_days", sa.Integer(), nullable=False, server_default="7")),
            ("final_project_title", sa.Column("final_project_title", sa.String(200), nullable=True)),
            ("final_project_description", sa.Column("final_project_description", sa.Text(), nullable=True)),
            ("final_project_outcomes", sa.Column("final_project_outcomes", sa.JSON(), nullable=True)),
        ]:
            if not _has_col(inspector, "topics", col_name):
                op.add_column("topics", col)

    if _has_table(inspector, "placement_results"):
        for col_name in ("questions_data", "submitted_answers", "review_breakdown"):
            if not _has_col(inspector, "placement_results", col_name):
                op.add_column("placement_results", sa.Column(col_name, sa.JSON(), nullable=True))

    if _has_table(inspector, "quiz_attempts"):
        if not _has_col(inspector, "quiz_attempts", "module_day"):
            op.add_column("quiz_attempts", sa.Column("module_day", sa.Integer(), nullable=True))
        if not _has_col(inspector, "quiz_attempts", "quiz_type"):
            op.add_column(
                "quiz_attempts",
                sa.Column("quiz_type", sa.String(50), nullable=False, server_default="practice"),
            )
        for col_name in ("questions_data", "review_breakdown"):
            if not _has_col(inspector, "quiz_attempts", col_name):
                op.add_column("quiz_attempts", sa.Column(col_name, sa.JSON(), nullable=True))

    if not _has_table(inspector, "assigned_projects"):
        op.create_table(
            "assigned_projects",
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("student_id", sa.String(36), sa.ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("topic", sa.String(200), nullable=False),
            sa.Column("project_name", sa.String(200), nullable=False),
            sa.Column("problem_statement", sa.Text(), nullable=False),
            sa.Column("tech_stack", sa.JSON(), nullable=False),
            sa.Column("expected_outcomes", sa.JSON(), nullable=False),
            sa.Column("duration_days", sa.Integer(), nullable=False, server_default="7"),
            sa.Column("assigned_at", sa.DateTime(), nullable=False),
            sa.Column("due_at", sa.DateTime(), nullable=False),
            sa.Column("status", sa.String(40), nullable=False, server_default="assigned"),
            sa.Column("assigned_by", sa.String(200), nullable=True),
        )

    if _has_table(inspector, "project_submissions"):
        for col_name, col in [
            ("is_final", sa.Column("is_final", sa.Boolean(), nullable=False, server_default=sa.text("0"))),
            ("assigned_project_id", sa.Column("assigned_project_id", sa.String(36), nullable=True)),
            ("within_deadline", sa.Column("within_deadline", sa.Boolean(), nullable=False, server_default=sa.text("1"))),
            ("tech_stack_json", sa.Column("tech_stack_json", sa.Text(), nullable=True)),
            ("interview_status", sa.Column("interview_status", sa.String(30), nullable=False, server_default="completed")),
            ("interview_score", sa.Column("interview_score", sa.Float(), nullable=False, server_default="0.0")),
            ("proctoring_violations", sa.Column("proctoring_violations", sa.Integer(), nullable=False, server_default="0")),
            ("interview_qa_json", sa.Column("interview_qa_json", sa.Text(), nullable=True)),
            ("questions_generated_at", sa.Column("questions_generated_at", sa.DateTime(), nullable=True)),
            ("interview_available_until", sa.Column("interview_available_until", sa.DateTime(), nullable=True)),
        ]:
            if not _has_col(inspector, "project_submissions", col_name):
                op.add_column("project_submissions", col)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if _has_table(inspector, "assigned_projects"):
        op.drop_table("assigned_projects")
