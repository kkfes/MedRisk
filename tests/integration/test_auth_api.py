from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import create_engine, inspect, text

from tests.conftest import INPUT

REGISTER, LOGIN, ME = (f"/api/v1/auth/{name}" for name in ("register", "login", "me"))
CREDENTIALS = {"email": "user@example.com", "password": "correct horse"}


def test_registered_user_can_sign_in(client, sign_up):
    sign_up()

    response = client.post(LOGIN, json=CREDENTIALS)

    assert response.status_code == 200
    body = response.json()
    assert (body["token_type"], body["expires_in"]) == ("bearer", 1800)
    headers = {"Authorization": f"Bearer {body['access_token']}"}
    assert client.get(ME, headers=headers).json() == body["user"]
    assert body["user"]["email"] == "user@example.com"


def test_email_is_unique_regardless_of_case(client, sign_up):
    sign_up()

    response = client.post(REGISTER, json={**CREDENTIALS, "email": "USER@Example.com"})

    assert response.status_code == 409


@pytest.mark.parametrize(
    "changes", [{"password": "wrong password"}, {"email": "nobody@example.com"}]
)
def test_wrong_credentials_are_refused(client, sign_up, changes):
    sign_up()

    assert client.post(LOGIN, json={**CREDENTIALS, **changes}).status_code == 401


@pytest.mark.parametrize("password", ["1234567", "x" * 73, "я" * 37])
def test_password_length_is_checked(client, password):
    response = client.post(REGISTER, json={**CREDENTIALS, "password": password})

    assert response.status_code == 422
    assert password not in response.text


def test_invalid_email_is_rejected(client):
    assert client.post(REGISTER, json={**CREDENTIALS, "email": "user"}).status_code == 422


def test_expired_token_is_refused(client, sign_up, settings):
    headers = sign_up()
    payload = jwt.decode(headers["Authorization"][7:], options={"verify_signature": False})
    payload["exp"] = datetime.now(UTC) - timedelta(seconds=1)
    expired = jwt.encode(payload, settings.jwt_secret.get_secret_value(), algorithm="HS256")

    assert client.get(ME, headers={"Authorization": f"Bearer {expired}"}).status_code == 401


def test_password_is_not_stored_in_plain_text(client, sign_up, settings):
    sign_up()

    with create_engine(settings.database_url).connect() as connection:
        stored = connection.execute(text("select password_hash from users")).scalar_one()
    assert stored.startswith("$2b$")


def test_deleting_the_account_erases_everything(client, sign_up, settings):
    headers = sign_up()
    client.post("/api/v1/assessments", json=INPUT, headers=headers)

    assert client.delete("/api/v1/account", headers=headers).status_code == 204

    assert client.get("/api/v1/assessments", headers=headers).status_code == 401
    with create_engine(settings.database_url).connect() as connection:
        for table in ("users", "assessments", "risk_results", "factor_contributions"):
            assert connection.execute(text(f"select count(*) from {table}")).scalar_one() == 0


def test_old_token_does_not_open_a_new_account(client, sign_up):
    old = sign_up()
    client.delete("/api/v1/account", headers=old)
    sign_up()

    assert client.get(ME, headers=old).status_code == 401


def test_migration_matches_the_models_and_can_be_reverted(client, settings):
    from alembic import command

    from app.db.migrations.config import alembic_config

    config = alembic_config(settings.database_url)
    command.check(config)
    command.downgrade(config, "base")

    assert inspect(create_engine(settings.database_url)).get_table_names() == ["alembic_version"]
