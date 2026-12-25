"""Database tables (see docs/architecture/diagrams/er-diagram.mmd)."""

from datetime import UTC, date, datetime
from uuid import uuid4

from sqlalchemy import (
    JSON,
    DateTime,
    ForeignKey,
    Index,
    MetaData,
    String,
    Text,
    TypeDecorator,
    UniqueConstraint,
    false,
    true,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class UtcDateTime(TypeDecorator):
    """Time zone aware on every database: SQLite forgets the zone of a DateTime."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def new_id() -> str:
    return str(uuid4())


def now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {datetime: UtcDateTime}


class User(Base):
    __tablename__ = "users"

    # Random, never reused: the token of a deleted account cannot open a newer one.
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str] = mapped_column(String(60))
    role: Mapped[str] = mapped_column(String(10), default="user")
    is_active: Mapped[bool] = mapped_column(default=True, server_default=true())
    # Set once a code from a letter was entered. Results are sent to confirmed addresses only.
    email_confirmed: Mapped[bool] = mapped_column(default=False, server_default=false())
    created_at: Mapped[datetime] = mapped_column(default=now)
    # Optional: with it the questionnaire fills in the age by itself.
    birth_date: Mapped[date | None]
    # The database deletes the records of an account: loading them one by one took seconds.
    assessments: Mapped[list["Assessment"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )
    lab_reports: Mapped[list["LabReport"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )
    lab_connection: Mapped["LabConnection | None"] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )
    push_subscriptions: Mapped[list["PushSubscription"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )


class ModelVersion(Base):
    __tablename__ = "model_versions"
    __table_args__ = (UniqueConstraint("version", "target"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    version: Mapped[str] = mapped_column(String(50))
    target: Mapped[str] = mapped_column(String(3))
    algorithm: Mapped[str] = mapped_column(String(50))
    training_data: Mapped[str] = mapped_column(String(200))
    metrics: Mapped[dict] = mapped_column(JSON)
    trained_at: Mapped[datetime]


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime]
    questionnaire: Mapped[dict] = mapped_column(JSON)
    unused_inputs: Mapped[list] = mapped_column(JSON)
    imputed_inputs: Mapped[list] = mapped_column(JSON)
    disclaimer: Mapped[str] = mapped_column(Text)
    results: Mapped[list["RiskResult"]] = relationship(
        cascade="all, delete-orphan", order_by="RiskResult.id", lazy="selectin"
    )


class RiskResult(Base):
    __tablename__ = "risk_results"
    __table_args__ = (UniqueConstraint("assessment_id", "target"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    assessment_id: Mapped[str] = mapped_column(ForeignKey("assessments.id", ondelete="CASCADE"))
    model_version_id: Mapped[int] = mapped_column(ForeignKey("model_versions.id"))  # NFR-08
    target: Mapped[str] = mapped_column(String(3))
    probability: Mapped[float]
    category: Mapped[str] = mapped_column(String(10))
    summary: Mapped[str] = mapped_column(Text)
    warnings: Mapped[list] = mapped_column(JSON)
    model_version: Mapped[ModelVersion] = relationship(lazy="joined", innerjoin=True)
    factors: Mapped[list["FactorRow"]] = relationship(
        cascade="all, delete-orphan", order_by="FactorRow.rank", lazy="selectin"
    )


class FactorRow(Base):
    __tablename__ = "factor_contributions"

    id: Mapped[int] = mapped_column(primary_key=True)
    risk_result_id: Mapped[int] = mapped_column(
        ForeignKey("risk_results.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    direction: Mapped[str] = mapped_column(String(10))
    contribution: Mapped[float]
    detail: Mapped[str] = mapped_column(String(200), server_default="")
    # Position in the whole report, over all targets.
    rank: Mapped[int]


class LabReport(Base):
    """Blood test values that a user chose to keep, or that a connected laboratory sent.

    A PDF they come from never gets here.
    """

    __tablename__ = "lab_reports"
    __table_args__ = (Index("ix_lab_reports_external", "user_id", "external_id", unique=True),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # The day the sample was taken, not the day of the upload.
    taken_on: Mapped[date]
    created_at: Mapped[datetime] = mapped_column(default=now)
    sex: Mapped[str | None] = mapped_column(String(6))
    entries: Mapped[list] = mapped_column(JSON)
    others: Mapped[list] = mapped_column(JSON)
    # Fasting, an illness, medicines and a pregnancy at the test; NULL when nothing was answered.
    conditions: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))
    # The laboratory that sent the values, NULL when the user entered or changed them.
    received_from: Mapped[str | None] = mapped_column(String(20))
    # The number that the laboratory gave the report: the same one is not stored twice.
    external_id: Mapped[str | None] = mapped_column(String(130))
    # When the user first opened a report that came by itself.
    opened_at: Mapped[datetime | None]


class LabConnection(Base):
    """The consent of a user to receive results from the laboratory (FR-31).

    The user tells the laboratory the code; without the key of a laboratory it opens nothing.
    """

    __tablename__ = "lab_connections"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    code: Mapped[str] = mapped_column(String(8), unique=True)
    consented_at: Mapped[datetime] = mapped_column(default=now)


class PushSubscription(Base):
    """A device that is reminded to repeat the assessment. The browser creates the address."""

    __tablename__ = "push_subscriptions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    endpoint: Mapped[str] = mapped_column(String(1000), unique=True)
    # The keys of the device: only it can read the notification.
    p256dh: Mapped[str] = mapped_column(String(87))
    auth: Mapped[str] = mapped_column(String(22))
    interval_months: Mapped[int]
    language: Mapped[str] = mapped_column(String(2))
    # When the reminder was turned on, changed or sent last.
    counted_from: Mapped[datetime]


class EmailCode(Base):
    """The one-time code of the last letter to an account, as a keyed hash."""

    __tablename__ = "email_codes"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    code_hash: Mapped[str] = mapped_column(String(64))
    attempts: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime]


class RegistrationCode(Base):
    """The code of somebody who has no account yet: no e-mail and no password is stored."""

    __tablename__ = "registration_codes"

    email_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    attempts: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime]


class LoginAttempt(Base):
    """A failed sign-in or a requested letter. Holds keyed hashes, never an e-mail or an address."""

    __tablename__ = "login_attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    account_key: Mapped[str] = mapped_column(String(64), index=True)
    address_key: Mapped[str] = mapped_column(String(64), index=True)
    created_at: Mapped[datetime] = mapped_column(default=now, index=True)
