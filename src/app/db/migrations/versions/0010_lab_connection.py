"""results from a connected laboratory"""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "lab_connections",
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("code", sa.String(length=8), nullable=False),
        sa.Column("consented_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_lab_connections_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", name=op.f("pk_lab_connections")),
        sa.UniqueConstraint("code", name=op.f("uq_lab_connections_code")),
    )
    op.add_column("lab_reports", sa.Column("received_from", sa.String(length=20), nullable=True))
    op.add_column("lab_reports", sa.Column("external_id", sa.String(length=130), nullable=True))
    op.add_column("lab_reports", sa.Column("opened_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index(
        "ix_lab_reports_external", "lab_reports", ["user_id", "external_id"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_lab_reports_external", table_name="lab_reports")
    with op.batch_alter_table("lab_reports") as batch_op:
        batch_op.drop_column("opened_at")
        batch_op.drop_column("external_id")
        batch_op.drop_column("received_from")
    op.drop_table("lab_connections")
