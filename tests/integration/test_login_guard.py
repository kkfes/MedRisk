from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app.main import create_app
from app.services import login_guard

LOGIN = "/api/v1/auth/login"
EMAIL = "user@example.com"


@pytest.fixture
def guess(client):
    def attempt(password: str = "wrong password", email: str = EMAIL, via: TestClient = client):
        return via.post(LOGIN, json={"email": email, "password": password})

    return attempt


@pytest.fixture
def other_address(client):
    return TestClient(client.app, client=("203.0.113.9", 50000))


@pytest.mark.parametrize("email", [EMAIL, "nobody@example.com"])
def test_guessing_is_stopped_for_known_and_unknown_accounts(sign_up, guess, email):
    sign_up()

    answers = [guess(email=email) for _ in range(6)]

    assert [answer.status_code for answer in answers] == [401] * 5 + [429]
    assert 0 < int(answers[-1].headers["retry-after"]) <= 15 * 60 + 1


def test_the_right_password_does_not_open_a_blocked_sign_in(sign_up, guess):
    sign_up()
    for _ in range(5):
        guess()

    assert guess("correct horse").status_code == 429


def test_the_block_ends_even_when_the_guessing_goes_on(sign_up, guess, monkeypatch):
    sign_up()
    start = login_guard.now()
    for _ in range(5):
        guess()
    monkeypatch.setattr(login_guard, "now", lambda: start + timedelta(minutes=14))
    assert guess().status_code == 429

    monkeypatch.setattr(login_guard, "now", lambda: start + timedelta(minutes=16))

    assert guess("correct horse").status_code == 200


def test_a_successful_sign_in_forgets_the_mistakes(sign_up, guess):
    sign_up()
    for _ in range(2):
        for _ in range(4):
            assert guess().status_code == 401
        assert guess("correct horse").status_code == 200


def test_the_owner_can_sign_in_from_another_address(sign_up, guess, other_address):
    sign_up()
    for _ in range(6):
        guess()

    assert guess("correct horse", via=other_address).status_code == 200


def test_one_address_cannot_try_many_accounts(guess, other_address, monkeypatch):
    monkeypatch.setattr(login_guard, "ADDRESS_LIMIT", 3)

    codes = [guess(email=f"user{n}@example.com").status_code for n in range(4)]

    assert codes == [401, 401, 401, 429]
    assert guess(via=other_address).status_code == 401


def test_many_addresses_cannot_try_one_account(client, guess, monkeypatch):
    monkeypatch.setattr(login_guard, "ACCOUNT_LIMIT", 3)

    codes = [
        guess(via=TestClient(client.app, client=(f"203.0.113.{n}", 50000))).status_code
        for n in range(4)
    ]

    assert codes == [401, 401, 401, 429]


def test_the_block_survives_a_restart(guess, settings):
    for _ in range(5):
        guess()

    with TestClient(create_app(settings)) as restarted:
        assert guess(via=restarted).status_code == 429


def test_neither_the_email_nor_the_address_is_stored(guess, settings):
    guess()

    with create_engine(settings.database_url).connect() as connection:
        row = str(connection.execute(text("select * from login_attempts")).one())
    assert EMAIL not in row
    assert "testclient" not in row
