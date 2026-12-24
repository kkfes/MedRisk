from datetime import UTC, date, datetime

import pytest

from app.schemas import age_on

PROFILE = "/api/v1/account/profile"


def years_ago(years: int) -> str:
    return f"{datetime.now(UTC).year - years}-01-01"


def test_date_of_birth_is_empty_then_saved_and_removed(client, sign_up):
    headers = sign_up()
    assert client.get(PROFILE, headers=headers).json() == {"birth_date": None}

    for value in ("1990-05-17", None):
        response = client.put(PROFILE, json={"birth_date": value}, headers=headers)
        assert response.status_code == 200, response.text
        assert client.get(PROFILE, headers=headers).json() == {"birth_date": value}


def test_only_the_owner_sees_the_date(client, sign_up):
    owner = sign_up()
    client.put(PROFILE, json={"birth_date": "1990-05-17"}, headers=owner)

    assert client.get(PROFILE, headers=sign_up("other@example.com")).json()["birth_date"] is None
    assert client.get(PROFILE).status_code == 401
    assert client.put(PROFILE, json={"birth_date": None}).status_code == 401
    assert "birth_date" not in client.get("/api/v1/auth/me", headers=owner).json()


@pytest.mark.parametrize("value", [years_ago(15), years_ago(95), years_ago(-1), "17.05.1990"])
def test_date_outside_the_questionnaire_is_refused(client, sign_up, value):
    response = client.put(PROFILE, json={"birth_date": value}, headers=sign_up())

    assert response.status_code == 422


def test_date_of_somebody_who_turned_91_can_still_be_read(client, sign_up, settings):
    from sqlalchemy import create_engine, text

    headers = sign_up()
    with create_engine(settings.database_url).begin() as connection:
        connection.execute(text("update users set birth_date = '1920-01-01'"))

    assert client.get(PROFILE, headers=headers).json() == {"birth_date": "1920-01-01"}


@pytest.mark.parametrize(
    ("day", "age"),
    [(date(2026, 5, 16), 35), (date(2026, 5, 17), 36), (date(2026, 12, 24), 36)],
)
def test_age_changes_on_the_birthday(day, age):
    assert age_on(date(1990, 5, 17), day) == age


def test_age_of_somebody_born_on_29_february():
    assert age_on(date(2000, 2, 29), date(2026, 2, 28)) == 25
    assert age_on(date(2000, 2, 29), date(2026, 3, 1)) == 26
