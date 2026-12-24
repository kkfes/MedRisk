"""Notifications on the devices of registered users (FR-17)."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep, SettingsDep
from app.db.models import PushSubscription, User, now
from app.schemas import PushKey, PushSubscriptionInput, PushSubscriptionOut
from app.services import push

router = APIRouter(prefix="/api/v1/push", tags=["notifications"])


@router.get("/key")
def get_key(settings: SettingsDep) -> PushKey:
    """The public key that a browser needs to subscribe."""
    return PushKey(public_key=push.public_key(settings))


@router.get("/subscriptions")
def list_all(user: CurrentUser, session: SessionDep) -> list[PushSubscriptionOut]:
    rows = session.scalars(select(PushSubscription).where(PushSubscription.user_id == user.id))
    return [to_out(session, row) for row in rows]


@router.post("/subscriptions")
def save(
    device: PushSubscriptionInput, user: CurrentUser, session: SessionDep
) -> PushSubscriptionOut:
    """Turns the reminder on for a device or changes it. The interval starts now.

    A device belongs to the account that turned it on last.
    """
    row = session.scalar(
        select(PushSubscription).where(PushSubscription.endpoint == device.endpoint)
    )
    if row is None:
        row = PushSubscription(endpoint=device.endpoint)
        session.add(row)
    row.user_id = user.id
    row.p256dh = device.keys.p256dh
    row.auth = device.keys.auth
    row.interval_months = device.interval_months
    row.language = device.language
    row.counted_from = now()
    session.commit()
    return to_out(session, row)


@router.delete("/subscriptions/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_one(subscription_id: str, user: CurrentUser, session: SessionDep) -> None:
    session.delete(find_or_404(session, user, subscription_id))
    session.commit()


@router.post(
    "/subscriptions/{subscription_id}/test",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        410: {"description": "The device no longer accepts notifications and was removed"},
        502: {"description": "The push service did not accept the notification"},
    },
)
def send_test(
    subscription_id: str, user: CurrentUser, session: SessionDep, settings: SettingsDep
) -> None:
    """Sends a notification now, so that the user sees how the reminder will look."""
    row = find_or_404(session, user, subscription_id)
    try:
        push.send(settings, row, push.test_message(row.language))
    except push.DeviceGoneError:
        session.delete(row)
        session.commit()
        raise HTTPException(
            status.HTTP_410_GONE, "This device no longer accepts notifications"
        ) from None
    except push.PushError:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "The notification could not be sent"
        ) from None


def to_out(session: SessionDep, row: PushSubscription) -> PushSubscriptionOut:
    return PushSubscriptionOut(
        id=row.id,
        endpoint=row.endpoint,
        interval_months=row.interval_months,
        language=row.language,
        next_reminder_at=push.next_reminder(row, push.last_assessment(session, row.user_id)),
    )


def find_or_404(session: SessionDep, user: User, subscription_id: str) -> PushSubscription:
    row = session.scalar(
        select(PushSubscription).where(
            PushSubscription.id == subscription_id, PushSubscription.user_id == user.id
        )
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The device was not found")
    return row
