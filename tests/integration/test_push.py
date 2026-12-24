import json
from base64 import urlsafe_b64decode, urlsafe_b64encode
from datetime import timedelta
from typing import get_args

import http_ece
import jwt
import pytest
import requests
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import reminders
from app.db.models import Assessment, PushSubscription, User, now
from app.main import create_app
from app.schemas import Language
from app.services import push
from tests.conftest import INPUT

URL = "/api/v1/push/subscriptions"
ENDPOINT = "https://web.push.apple.com/QGuQyavXutnMH"
AUTH = bytes(range(16))


def base64url(value: bytes) -> str:
    return urlsafe_b64encode(value).rstrip(b"=").decode()


class Device:
    """A browser: its keys and the requests that reach its push service."""

    def __init__(self):
        self.key = ec.generate_private_key(ec.SECP256R1())
        self.requests = []
        self.answer = 201

    def body(self, **changes) -> dict:
        point = self.key.public_key().public_bytes(
            serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
        )
        keys = {"p256dh": base64url(point), "auth": base64url(AUTH)}
        return {"endpoint": ENDPOINT, "keys": keys, **changes}

    def post(self, _session, url, data=None, headers=None, **_options):
        if isinstance(self.answer, Exception):
            raise self.answer
        self.requests.append((url, data, headers))
        response = requests.Response()
        response.status_code = self.answer
        return response

    def messages(self) -> list[dict]:
        return [
            json.loads(http_ece.decrypt(data, private_key=self.key, auth_secret=AUTH))
            for _, data, _ in self.requests
        ]


@pytest.fixture
def device(monkeypatch) -> Device:
    device = Device()
    monkeypatch.setattr(requests.Session, "post", device.post.__get__(device))
    monkeypatch.setattr(requests, "post", lambda url, **options: device.post(None, url, **options))
    return device


@pytest.fixture
def days_pass(client):
    """Move everything that the reminders look at into the past."""

    def move(days: int) -> None:
        with Session(client.app.state.engine) as session:
            for row in session.scalars(select(PushSubscription)):
                row.counted_from -= timedelta(days=days)
            for row in session.scalars(select(Assessment)):
                row.created_at -= timedelta(days=days)
            session.commit()

    return move


def test_a_device_is_reminded_when_the_interval_is_over(client, sign_up, device, days_pass):
    owner = sign_up()
    client.post(URL, json=device.body(interval_months=1, language="ru"), headers=owner)

    days_pass(29)
    reminders.check(client.app)
    assert device.requests == []

    days_pass(1)
    reminders.check(client.app)
    reminders.check(client.app)

    texts = push.TEXTS["ru"]
    assert device.messages() == [
        {"title": texts["reminder_title"], "body": texts["reminder_body"], "url": "/reminder"}
    ]
    days_pass(30)
    reminders.check(client.app)
    assert len(device.requests) == 2


def test_a_new_assessment_postpones_the_reminder(client, sign_up, device, days_pass):
    owner = sign_up()
    client.post(URL, json=device.body(interval_months=1), headers=owner)
    days_pass(20)
    client.post("/api/v1/assessments", json=INPUT, headers=owner)
    days_pass(20)

    reminders.check(client.app)
    assert device.requests == []

    days_pass(10)
    reminders.check(client.app)
    assert len(device.requests) == 1


def test_nobody_else_can_send_a_test(client, sign_up, device):
    created = client.post(URL, json=device.body(), headers=sign_up()).json()

    other = sign_up("other@example.com")
    assert client.post(f"{URL}/{created['id']}/test", headers=other).status_code == 404
    assert device.requests == []


def test_a_test_notification_is_signed_and_encrypted(client, sign_up, device):
    owner = sign_up()
    created = client.post(URL, json=device.body(), headers=owner).json()

    assert client.post(f"{URL}/{created['id']}/test", headers=owner).status_code == 204

    [(url, data, headers)] = device.requests
    assert url == ENDPOINT
    assert b"Notifications work" not in data
    assert device.messages()[0]["title"] == "Notifications work"
    token, key = headers["Authorization"].removeprefix("vapid t=").split(",k=")
    assert key == client.get("/api/v1/push/key").json()["public_key"]
    point = urlsafe_b64decode(key + "=")
    public = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), point)
    claims = jwt.decode(token, public, ["ES256"], audience="https://web.push.apple.com")
    assert claims["sub"].startswith(("mailto:", "https://"))


def test_the_key_survives_a_restart(client, settings):
    key = client.get("/api/v1/push/key").json()

    assert TestClient(create_app(settings)).get("/api/v1/push/key").json() == key


def test_saving_again_changes_the_same_device(client, sign_up, device):
    owner = sign_up()
    first = client.post(URL, json=device.body(interval_months=1), headers=owner).json()
    second = client.post(URL, json=device.body(interval_months=6), headers=owner).json()

    assert second["id"] == first["id"]
    assert second["next_reminder_at"] > first["next_reminder_at"]
    assert client.get(URL, headers=owner).json() == [second]


def test_a_device_belongs_to_the_last_account(client, sign_up, device):
    first, second = sign_up(), sign_up("other@example.com")
    client.post(URL, json=device.body(), headers=first)
    client.post(URL, json=device.body(), headers=second)

    assert client.get(URL, headers=first).json() == []
    assert len(client.get(URL, headers=second).json()) == 1


def test_a_device_can_be_turned_off_by_its_owner_only(client, sign_up, device):
    owner = sign_up()
    created = client.post(URL, json=device.body(), headers=owner).json()

    other = sign_up("other@example.com")
    assert client.delete(f"{URL}/{created['id']}", headers=other).status_code == 404
    assert client.delete(f"{URL}/{created['id']}", headers=owner).status_code == 204
    assert client.get(URL, headers=owner).json() == []


def test_a_guest_has_no_reminders(client, device):
    assert client.post(URL, json=device.body()).status_code == 401
    assert client.get(URL).status_code == 401


@pytest.mark.parametrize(
    "endpoint",
    [
        "http://fcm.googleapis.com/fcm/send/1",
        "https://db:5432/",
        "https://169.254.169.254/latest/meta-data",
        "https://push.apple.com.example.com/1",
        "https://fcm.googleapis.com:8080/1",
        "https://fcm.googleapis.com@example.com/1",
        "https://example.com/https://fcm.googleapis.com/",
        "https://example.com\\.push.apple.com/1",
        "https://example.com?.push.apple.com/1",
        "https://example.com#.push.apple.com/1",
    ],
)
def test_only_known_push_services_are_called(client, sign_up, device, endpoint):
    answer = client.post(URL, json=device.body(endpoint=endpoint), headers=sign_up())

    assert answer.status_code == 422


@pytest.mark.parametrize(
    "endpoint",
    [
        "https://fcm.googleapis.com/fcm/send/abc:def",
        "https://updates.push.services.mozilla.com/wpush/v2/abc",
        "https://db5p.notify.windows.com/w/?token=abc",
    ],
)
def test_the_browsers_are_accepted(client, sign_up, device, endpoint):
    answer = client.post(URL, json=device.body(endpoint=endpoint), headers=sign_up())

    assert answer.status_code == 200


def test_a_wrong_key_is_refused(client, sign_up, device):
    body = device.body()
    body["keys"]["p256dh"] = "B" + "A" * 86

    assert client.post(URL, json=body, headers=sign_up()).status_code == 422


def test_a_removed_app_is_forgotten(client, sign_up, device, days_pass):
    owner = sign_up()
    created = client.post(URL, json=device.body(), headers=owner).json()
    device.answer = 410

    assert client.post(f"{URL}/{created['id']}/test", headers=owner).status_code == 410
    assert client.get(URL, headers=owner).json() == []

    client.post(URL, json=device.body(), headers=owner)
    days_pass(91)
    reminders.check(client.app)
    assert client.get(URL, headers=owner).json() == []


@pytest.mark.parametrize("answer", [500, requests.ConnectionError()])
def test_a_failed_reminder_is_sent_later(client, sign_up, device, days_pass, answer):
    owner = sign_up()
    created = client.post(URL, json=device.body(), headers=owner).json()
    device.answer = answer
    assert client.post(f"{URL}/{created['id']}/test", headers=owner).status_code == 502
    days_pass(91)
    reminders.check(client.app)

    device.requests.clear()
    device.answer = 201
    reminders.check(client.app)
    assert len(device.requests) == 1


def test_a_deactivated_account_is_not_reminded(client, sign_up, device, days_pass):
    client.post(URL, json=device.body(), headers=sign_up())
    days_pass(91)
    with Session(client.app.state.engine) as session:
        session.scalar(select(User)).is_active = False
        session.commit()

    reminders.check(client.app)

    assert device.requests == []


def test_the_devices_are_deleted_with_the_account(client, sign_up, device):
    owner = sign_up()
    client.post(URL, json=device.body(), headers=owner)
    client.delete("/api/v1/account", headers=owner)

    with Session(client.app.state.engine) as session:
        assert session.scalar(select(func.count()).select_from(PushSubscription)) == 0


def test_the_server_checks_by_itself(client, sign_up, device, days_pass, settings, monkeypatch):
    client.post(URL, json=device.body(), headers=sign_up())
    days_pass(91)
    checked = []
    monkeypatch.setattr(reminders, "check", lambda app: checked.append(now()))

    with TestClient(create_app(settings.model_copy(update={"reminder_check_minutes": 60}))) as own:
        own.get("/health")

    assert len(checked) == 1


def test_every_language_has_every_text():
    assert set(push.TEXTS) == set(get_args(Language))
    assert all(texts.keys() == push.TEXTS["en"].keys() for texts in push.TEXTS.values())
