import re
import smtplib
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.main import create_app
from app.services import auth, email_codes, login_guard, mail
from tests.conftest import INPUT

EMAIL = "user@example.com"
CODE = "/api/v1/auth/code"


@pytest.fixture
def settings(settings):
    return settings.model_copy(update={"smtp_host": "mail.test", "site_url": "https://site.test/"})


@pytest.fixture
def sign_up(client):
    """An account from the time before the registration asked for a code."""

    def register(email: str = EMAIL) -> dict[str, str]:
        with Session(client.app.state.engine) as session:
            auth.register(session, email, "correct horse", email_confirmed=False)
        answer = client.post(
            "/api/v1/auth/login", json={"email": email, "password": "correct horse"}
        )
        return {"Authorization": f"Bearer {answer.json()['access_token']}"}

    return register


class FakeServer:
    def __init__(self):
        self.letters = []
        self.error = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return None

    def send_message(self, message):
        if self.error:
            raise self.error
        self.letters.append(message)

    def text(self) -> str:
        return self.letters[-1].get_body(("plain",)).get_content()

    def code(self) -> str:
        return re.search(r"^\d{6}$", self.text(), re.MULTILINE)[0]


@pytest.fixture
def mailbox(monkeypatch):
    server = FakeServer()
    monkeypatch.setattr(mail, "connect", lambda _settings: server)
    return server


@pytest.fixture
def ask(client, mailbox):
    def request(email: str = EMAIL, language: str = "en", via: TestClient = client):
        return via.post(CODE, json={"email": email, "language": language})

    return request


@pytest.fixture
def enter(client):
    def attempt(code: str, email: str = EMAIL, via: TestClient = client):
        return via.post(f"{CODE}/login", json={"email": email, "code": code})

    return attempt


REGISTER = "/api/v1/auth/register"


@pytest.fixture
def ask_to_register(client, mailbox):
    def request(email: str = EMAIL, language: str = "en"):
        return client.post(f"{REGISTER}/code", json={"email": email, "language": language})

    return request


@pytest.fixture
def register(client):
    def attempt(code: str | None = None, email: str = EMAIL, password: str = "correct horse"):
        body = {"email": email, "password": password, "code": code}
        return client.post(REGISTER, json=body)

    return attempt


def accounts(settings) -> int:
    with create_engine(settings.database_url).connect() as connection:
        return connection.execute(text("select count(*) from users")).scalar()


def other(code: str) -> str:
    return f"{(int(code) + 1) % 1_000_000:06}"


def test_a_code_signs_in_once_and_confirms_the_address(client, sign_up, ask, enter, mailbox):
    before = client.get("/api/v1/auth/me", headers=sign_up()).json()
    assert before["email_confirmed"] is False

    assert ask("User@Example.com").json() == {"expires_in": 600}
    code = mailbox.code()
    answer = enter(code)

    assert mailbox.letters[-1]["To"] == EMAIL
    assert answer.status_code == 200
    headers = {"Authorization": f"Bearer {answer.json()['access_token']}"}
    after = client.get("/api/v1/auth/me", headers=headers).json()
    assert after == {**before, "email_confirmed": True}
    assert enter(code).status_code == 401


def test_an_unknown_address_gets_the_same_answer_and_no_letter(sign_up, ask, enter, mailbox):
    sign_up()
    known, unknown = ask(), ask("nobody@example.com")

    assert (known.status_code, known.json()) == (unknown.status_code, unknown.json())
    assert len(mailbox.letters) == 1
    assert enter("123456", "nobody@example.com").json() == enter(other(mailbox.code())).json()


def test_a_code_expires(sign_up, ask, enter, mailbox, monkeypatch):
    sign_up()
    ask()
    later = email_codes.now() + timedelta(minutes=10, seconds=1)
    monkeypatch.setattr(email_codes, "now", lambda: later)

    assert enter(mailbox.code()).status_code == 401


def test_a_new_code_replaces_the_old_one(sign_up, ask, enter, mailbox, monkeypatch):
    sign_up()
    codes = iter([111111, 222222])
    monkeypatch.setattr(email_codes.secrets, "randbelow", lambda _limit: next(codes))
    ask()
    ask()

    assert enter("111111").status_code == 401
    assert enter("222222").status_code == 200


def test_a_code_dies_after_five_wrong_tries_from_any_address(client, sign_up, ask, enter, mailbox):
    sign_up()
    ask()
    code = mailbox.code()
    for n in range(5):
        visitor = TestClient(client.app, client=(f"203.0.113.{n}", 50000))
        assert enter(other(code), via=visitor).status_code == 401

    assert enter(code).status_code == 401


def test_the_code_of_one_account_does_not_open_another(sign_up, ask, enter, mailbox):
    sign_up()
    sign_up("other@example.com")
    ask()

    assert enter(mailbox.code(), "other@example.com").status_code == 401


def test_a_mailbox_cannot_be_flooded(client, sign_up, ask, mailbox):
    sign_up()
    visitors = [TestClient(client.app, client=(f"203.0.113.{n}", 50000)) for n in range(6)]

    answers = [ask(via=visitor) for visitor in visitors]

    assert [answer.status_code for answer in answers] == [202] * 5 + [429]
    assert int(answers[-1].headers["retry-after"]) > 0
    assert len(mailbox.letters) == 5


def test_a_deactivated_account_gets_no_code(client, sign_up, ask, enter, mailbox, settings):
    sign_up()
    ask()
    with create_engine(settings.database_url).begin() as connection:
        connection.execute(text("update users set is_active = false"))

    assert enter(mailbox.code()).status_code == 401
    assert ask().status_code == 202
    assert len(mailbox.letters) == 1


def test_the_code_is_not_stored_readable_and_goes_with_the_account(
    client, sign_up, ask, mailbox, settings
):
    headers = sign_up()
    ask()
    query = text("select * from email_codes")
    with create_engine(settings.database_url).connect() as connection:
        assert mailbox.code() not in str(connection.execute(query).one())

    client.delete("/api/v1/account", headers=headers)

    with create_engine(settings.database_url).connect() as connection:
        assert connection.execute(query).all() == []


@pytest.fixture
def confirmed(sign_up, ask, enter, mailbox):
    sign_up()
    ask()
    token = enter(mailbox.code()).json()["access_token"]
    mailbox.letters.clear()
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def send(client):
    def request(headers: dict, language: str = "en", assessment_id: str | None = None):
        if assessment_id is None:
            created = client.post("/api/v1/assessments", json=INPUT, headers=headers)
            assessment_id = created.json()["id"]
        return client.post(
            f"/api/v1/assessments/{assessment_id}/email",
            json={"language": language},
            headers=headers,
        )

    return request


@pytest.mark.parametrize(
    ("language", "words"),
    [
        ("en", ["Cardiovascular disease", "Type 2 diabetes", "Move more", "not a diagnosis"]),
        ("ru", ["Болезни сердца и сосудов", "Диабет 2 типа", "Больше двигайтесь", "не диагноз"]),
        (
            "kk",
            ["Бауырдың майлы ауруы", "2-типті қант диабеті", "Көбірек қозғалыңыз", "диагноз да"],
        ),
    ],
)
def test_a_result_is_sent_to_the_confirmed_address(confirmed, send, mailbox, language, words):
    assert send(confirmed, language).status_code == 204

    letter = mailbox.letters[0]
    assert letter["To"] == EMAIL
    assert not re.search(r"\d", letter["Subject"])
    html = letter.get_body(("html",)).get_content()
    for word in [*words, "%", "https://site.test/history"]:
        assert word in mailbox.text()
        assert word in html


def test_a_result_is_not_sent_to_an_unconfirmed_address(sign_up, send, mailbox):
    assert send(sign_up()).status_code == 409
    assert mailbox.letters == []


def test_nobody_can_send_the_result_of_somebody_else(client, sign_up, confirmed, send, mailbox):
    foreign = client.post(
        "/api/v1/assessments", json=INPUT, headers=sign_up("other@example.com")
    ).json()["id"]

    assert send(confirmed, assessment_id=foreign).status_code == 404
    assert send({}, assessment_id=foreign).status_code == 401
    assert mailbox.letters == []


def test_a_refused_letter_is_reported_without_the_address(confirmed, send, mailbox, caplog):
    mailbox.error = smtplib.SMTPRecipientsRefused({EMAIL: (550, b"unknown")})

    assert send(confirmed).status_code == 502
    assert "SMTPRecipientsRefused" in caplog.text
    assert EMAIL not in caplog.text


def test_a_failed_code_letter_does_not_reveal_the_account(sign_up, ask, mailbox):
    sign_up()
    mailbox.error = OSError()

    assert ask().status_code == 202


def test_a_server_without_mail_says_so(settings, client, sign_up):
    without = settings.model_copy(update={"smtp_host": ""})
    with TestClient(create_app(without)) as server:
        assert server.post(CODE, json={"email": EMAIL}).status_code == 503


def test_an_account_exists_only_after_the_right_code(
    client, ask_to_register, register, mailbox, settings
):
    assert ask_to_register("User@Example.com").json() == {"code_required": True, "expires_in": 600}
    code = mailbox.code()
    for wrong in (None, other(code)):
        assert register(wrong).status_code == 401
    assert accounts(settings) == 0

    answer = register(code)

    assert answer.status_code == 201
    assert answer.json()["user"]["email_confirmed"] is True
    assert accounts(settings) == 1
    login = {"email": EMAIL, "password": "correct horse"}
    assert client.post("/api/v1/auth/login", json=login).status_code == 200


def test_a_registration_code_works_for_its_address_only(ask_to_register, register, mailbox):
    ask_to_register()

    assert register(mailbox.code(), "other@example.com").status_code == 401


def test_a_registration_code_expires(ask_to_register, register, mailbox, monkeypatch):
    ask_to_register()
    later = email_codes.now() + timedelta(minutes=10, seconds=1)
    monkeypatch.setattr(email_codes, "now", lambda: later)

    assert register(mailbox.code()).status_code == 401


def test_a_taken_address_gets_no_registration_code(sign_up, ask_to_register, register, mailbox):
    sign_up()

    assert ask_to_register().status_code == 409
    assert register("123456").status_code == 409
    assert mailbox.letters == []


def test_a_visitor_cannot_send_letters_to_many_strangers(ask_to_register, mailbox, monkeypatch):
    monkeypatch.setattr(login_guard, "LETTER_ADDRESS_LIMIT", 3)

    codes = [ask_to_register(f"user{n}@example.com").status_code for n in range(4)]

    assert codes == [200, 200, 200, 429]
    assert len(mailbox.letters) == 3


def test_an_address_that_the_mail_server_refuses_is_reported(ask_to_register, mailbox):
    mailbox.error = smtplib.SMTPRecipientsRefused({EMAIL: (550, b"unknown")})

    assert ask_to_register().status_code == 502


def test_the_address_of_an_unfinished_registration_is_not_stored(
    ask_to_register, mailbox, settings
):
    ask_to_register()

    with create_engine(settings.database_url).connect() as connection:
        row = str(connection.execute(text("select * from registration_codes")).one())
    assert EMAIL not in row
    assert mailbox.code() not in row


def test_a_server_without_mail_registers_without_a_code(settings, client):
    without = settings.model_copy(update={"smtp_host": ""})
    with TestClient(create_app(without)) as server:
        sent = server.post(f"{REGISTER}/code", json={"email": EMAIL})
        answer = server.post(REGISTER, json={"email": EMAIL, "password": "correct horse"})

    assert sent.json()["code_required"] is False
    assert answer.status_code == 201
    assert answer.json()["user"]["email_confirmed"] is False
