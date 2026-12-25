"""Notifications on the devices of a user: a reminder to repeat the assessment (FR-17) and the
news that a laboratory sent results (FR-31).

The texts name no result and no disease: a notification is readable on a locked screen.
"""

import json
import logging
from base64 import urlsafe_b64encode
from dataclasses import dataclass
from datetime import datetime, timedelta

import requests
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from py_vapid import Vapid02
from pywebpush import WebPushException, webpush
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import Assessment, PushSubscription, User, now

logger = logging.getLogger("app.push")

TIMEOUT = 10  # seconds
KEPT_FOR = int(timedelta(days=7).total_seconds())  # while the device is offline
GONE = (404, 410)
DAYS = {1: 30, 3: 91, 6: 182}  # by the number of months
CURVE = ec.SECP256R1()
CURVE_ORDER = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551

# The site opens this address through the sign-in: the result of a guest is not stored.
REMINDER_URL = "/reminder"
# The site opens a received laboratory report here, with its explanation (FR-31).
RECEIVED_URL = "/labs/received/{id}"
TEXTS = {
    "en": {
        "reminder_title": "Time to check again",
        "reminder_body": "Answer the MedRisk questions again and see what has changed.",
        "results_title": "A new test result is ready",
        "results_body": "Open MedRisk to read the explanation.",
        "test_title": "Notifications work",
        "test_body": "This is how MedRisk will remind you to repeat the assessment.",
    },
    "ru": {
        "reminder_title": "Пора проверить себя снова",
        "reminder_body": "Ответьте на вопросы MedRisk ещё раз и посмотрите, что изменилось.",
        "results_title": "Готов новый анализ",
        "results_body": "Откройте MedRisk, чтобы прочитать объяснение.",
        "test_title": "Уведомления работают",
        "test_body": "Так MedRisk напомнит, что пора пройти оценку снова.",
    },
    "kk": {
        "reminder_title": "Өзіңізді қайта тексеретін уақыт келді",
        "reminder_body": "MedRisk сұрақтарына қайта жауап беріп, не өзгергенін көріңіз.",
        "results_title": "Жаңа талдау дайын",
        "results_body": "Түсіндірмесін оқу үшін MedRisk сайтын ашыңыз.",
        "test_title": "Хабарландырулар жұмыс істейді",
        "test_body": "MedRisk бағалаудан қайта өтуді осылай еске салады.",
    },
}


class PushError(Exception):
    pass


class DeviceGoneError(PushError):
    """The person removed the app or withdrew the permission."""


@dataclass(frozen=True)
class Message:
    title: str
    body: str
    url: str


def reminder(language: str) -> Message:
    texts = TEXTS[language]
    return Message(texts["reminder_title"], texts["reminder_body"], REMINDER_URL)


def new_results(language: str, report_id: str) -> Message:
    texts = TEXTS[language]
    return Message(texts["results_title"], texts["results_body"], RECEIVED_URL.format(id=report_id))


def test_message(language: str) -> Message:
    texts = TEXTS[language]
    return Message(texts["test_title"], texts["test_body"], "/app")


def private_key(settings: Settings) -> ec.EllipticCurvePrivateKey:
    """The key that identifies this server to the push services (VAPID, RFC 8292).

    It is derived from JWT_SECRET, so there is no second secret to set up. After a change of the
    secret a device has to turn the notifications on again; the site notices that by itself.
    """
    secret = settings.jwt_secret.get_secret_value().encode()
    # 48 bytes for a number of 32: the remainder is then evenly spread.
    material = HKDF(hashes.SHA256(), 48, salt=None, info=b"medrisk web push key").derive(secret)
    return ec.derive_private_key(int.from_bytes(material, "big") % (CURVE_ORDER - 1) + 1, CURVE)


def public_key(settings: Settings) -> str:
    point = (
        private_key(settings)
        .public_key()
        .public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    )
    return urlsafe_b64encode(point).rstrip(b"=").decode()


def send(settings: Settings, device: PushSubscription, message: Message) -> None:
    # Apple refuses a contact that is neither an https address nor an e-mail.
    contact = settings.site_url.rstrip("/")
    if not contact.startswith("https://"):
        contact = "mailto:medrisk@localhost"
    try:
        webpush(
            {"endpoint": device.endpoint, "keys": {"p256dh": device.p256dh, "auth": device.auth}},
            data=json.dumps(message.__dict__, ensure_ascii=False),
            vapid_private_key=Vapid02(private_key(settings)),
            vapid_claims={"sub": contact},
            ttl=KEPT_FOR,
            timeout=TIMEOUT,
        )
    except WebPushException as error:
        code = error.response.status_code if error.response is not None else None
        # Only the code: the text of the error can contain the address of the device.
        kind = DeviceGoneError if code in GONE else PushError
        raise kind(f"The push service answered {code}") from error
    except requests.RequestException as error:
        raise PushError(type(error).__name__) from error


def last_assessment(session: Session, user_id: str) -> datetime | None:
    return session.scalar(
        select(func.max(Assessment.created_at)).where(Assessment.user_id == user_id)
    )


def next_reminder(device: PushSubscription, assessed_at: datetime | None) -> datetime:
    """A new assessment starts the interval again, also for the time of the day."""
    start = max(device.counted_from, assessed_at) if assessed_at else device.counted_from
    return start + timedelta(days=DAYS[device.interval_months])


def send_due(session: Session, settings: Settings) -> tuple[int, int]:
    """Send every reminder whose time has come. Returns the numbers of sent and failed ones."""
    sent = failed = 0
    rows = session.execute(
        select(PushSubscription, func.max(Assessment.created_at))
        .join(User, User.id == PushSubscription.user_id)
        .outerjoin(Assessment, Assessment.user_id == User.id)
        .where(User.is_active)
        .group_by(PushSubscription.id)
    ).all()
    for device, assessed_at in rows:
        if next_reminder(device, assessed_at) > now():
            continue
        before = device.counted_from
        if not claim(session, device, before):
            continue
        try:
            send(settings, device, reminder(device.language))
            sent += 1
        except DeviceGoneError:
            session.delete(device)
        except PushError:
            device.counted_from = before  # the next check tries again
            failed += 1
        session.commit()
    return sent, failed


def announce_results(session: Session, settings: Settings, user_id: str, report_id: str) -> None:
    """Tell every device of the user. A failure is not repeated: the site shows the news as well."""
    devices = session.scalars(select(PushSubscription).where(PushSubscription.user_id == user_id))
    for device in devices.all():
        try:
            send(settings, device, new_results(device.language, report_id))
        except DeviceGoneError:
            session.delete(device)
        except PushError as error:
            logger.warning("The news of a laboratory report was not sent: %s", error)
    session.commit()


def claim(session: Session, device: PushSubscription, before: datetime) -> bool:
    """Start the next interval first: a second server must not send the same reminder."""
    changed = session.execute(
        update(PushSubscription)
        .where(PushSubscription.id == device.id, PushSubscription.counted_from == before)
        .values(counted_from=now())
    )
    session.commit()
    if not changed.rowcount:
        return False
    session.refresh(device)
    return True
