import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import AdminUserDep, BundleDep, SessionDep, get_admin
from app.db.models import User
from app.schemas import AdminModel, AdminUser, AdminUserPage
from app.services import admin

logger = logging.getLogger("app.admin")
# The dependency of the router guards every endpoint, also one that is added later.
router = APIRouter(prefix="/api/v1/admin", tags=["admin"], dependencies=[Depends(get_admin)])


@router.get("/users")
def list_users(
    session: SessionDep,
    search: Annotated[str, Query(max_length=320, description="A part of the e-mail.")] = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0, le=1_000_000)] = 0,
) -> AdminUserPage:
    """Accounts, newest first, without any health data."""
    return admin.users(session, search, limit, offset)


@router.post("/users/{user_id}/deactivate")
def deactivate(user_id: str, current: AdminUserDep, session: SessionDep) -> AdminUser:
    """Closes the account at once: its tokens stop working too. The records are kept."""
    if user_id == current.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "You cannot deactivate your own account")
    return change(session, current, user_id, active=False)


@router.post("/users/{user_id}/activate")
def activate(user_id: str, current: AdminUserDep, session: SessionDep) -> AdminUser:
    return change(session, current, user_id, active=True)


@router.get("/models")
def list_models(session: SessionDep, bundle: BundleDep) -> list[AdminModel]:
    return admin.models(session, bundle)


def change(session: SessionDep, current: User, user_id: str, active: bool) -> AdminUser:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The account was not found")
    result = admin.set_active(session, user, active)
    logger.info("admin=%s user=%s active=%s", current.id, user.id, active)
    return result
