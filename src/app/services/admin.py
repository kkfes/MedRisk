"""Accounts and model versions as an administrator sees them (FR-08).

An administrator never sees the health data of a user, only the number of assessments.
"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Assessment, ModelVersion, RiskResult, User
from app.ml.bundle import ModelBundle
from app.schemas import AdminModel, AdminUser, AdminUserPage


def users(session: Session, search: str, limit: int, offset: int) -> AdminUserPage:
    matches = User.email.contains(search.strip().lower(), autoescape=True)
    count = (
        select(func.count()).where(Assessment.user_id == User.id).correlate(User).scalar_subquery()
    )
    rows = session.execute(
        select(User, count)
        .where(matches)
        .order_by(User.created_at.desc(), User.id)
        .limit(limit)
        .offset(offset)
    )
    return AdminUserPage(
        total=session.scalar(select(func.count()).select_from(User).where(matches)),
        items=[admin_user(user, assessments) for user, assessments in rows],
    )


def admin_user(user: User, assessments: int) -> AdminUser:
    return AdminUser(
        id=user.id,
        email=user.email,
        role=user.role,
        email_confirmed=user.email_confirmed,
        created_at=user.created_at,
        is_active=user.is_active,
        assessments=assessments,
    )


def set_active(session: Session, user: User, active: bool) -> AdminUser:
    user.is_active = active
    session.commit()
    count = select(func.count()).select_from(Assessment).where(Assessment.user_id == user.id)
    return admin_user(user, session.scalar(count))


def models(session: Session, bundle: ModelBundle) -> list[AdminModel]:
    """The served models first, then the older versions that stored results still refer to."""
    stored = {
        (row.version, row.target): (row, results)
        for row, results in session.execute(
            select(ModelVersion, func.count(RiskResult.id))
            .outerjoin(RiskResult)
            .group_by(ModelVersion.id)
            .order_by(ModelVersion.trained_at.desc(), ModelVersion.target)
        )
    }
    served = [
        AdminModel(
            version=bundle.version,
            target=target,
            algorithm=model.algorithm,
            training_data=model.dataset,
            trained_at=bundle.trained_at,
            metrics=model.metrics,
            is_current=True,
            results=stored.pop((bundle.version, target), (None, 0))[1],
        )
        for target, model in sorted(bundle.models.items())
    ]
    older = [
        AdminModel(
            version=row.version,
            target=row.target,
            algorithm=row.algorithm,
            training_data=row.training_data,
            trained_at=row.trained_at,
            metrics=row.metrics,
            is_current=False,
            results=results,
        )
        for row, results in stored.values()
    ]
    return served + older
