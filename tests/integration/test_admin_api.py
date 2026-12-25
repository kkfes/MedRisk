import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.set_role import set_role
from tests.conftest import INPUT

ADMIN = "/api/v1/admin"


@pytest.fixture
def admin(sign_up, settings):
    """The authorization header of an administrator."""
    headers = sign_up("admin@example.com")
    with Session(create_engine(settings.database_url)) as session:
        assert set_role(session, "Admin@example.com", "admin")
    return headers


def account(client, headers) -> dict:
    return client.get("/api/v1/auth/me", headers=headers).json()


ENDPOINTS = [
    ("GET", "/users"),
    ("POST", "/users/some-id/deactivate"),
    ("POST", "/users/some-id/activate"),
    ("GET", "/models"),
]


@pytest.mark.parametrize(("method", "path"), ENDPOINTS)
def test_only_an_administrator_gets_in(client, sign_up, method, path):
    assert client.request(method, ADMIN + path).status_code == 401
    assert client.request(method, ADMIN + path, headers=sign_up()).status_code == 403


def test_every_admin_endpoint_is_in_the_authorization_test(client):
    paths = client.get("/openapi.json").json()["paths"]
    found = {
        (method.upper(), path.removeprefix(ADMIN))
        for path, methods in paths.items()
        if path.startswith(ADMIN)
        for method in methods
    }

    assert found == {(method, path.replace("some-id", "{user_id}")) for method, path in ENDPOINTS}


def test_users_are_listed_without_health_data(client, sign_up, admin):
    client.post("/api/v1/assessments", json=INPUT, headers=sign_up())

    page = client.get(f"{ADMIN}/users", headers=admin).json()

    assert page["total"] == 2
    newest = page["items"][0]
    assert set(newest) == {
        "id",
        "email",
        "role",
        "email_confirmed",
        "created_at",
        "is_active",
        "assessments",
    }
    assert (newest["email"], newest["role"]) == ("user@example.com", "user")
    assert (newest["is_active"], newest["assessments"]) == (True, 1)


def test_users_are_searched_and_paged(client, sign_up, admin):
    for name in ("anna", "a_b", "berik"):
        sign_up(f"{name}@example.com")

    def emails(**params):
        page = client.get(f"{ADMIN}/users", params=params, headers=admin).json()
        return page["total"], [user["email"] for user in page["items"]]

    assert emails(search="ANNA") == (1, ["anna@example.com"])
    assert emails(search="_") == (1, ["a_b@example.com"])
    assert emails(limit=2, offset=1) == (4, ["a_b@example.com", "anna@example.com"])


def test_a_deactivated_account_is_closed_at_once_and_keeps_its_records(client, sign_up, admin):
    user = sign_up()
    client.post("/api/v1/assessments", json=INPUT, headers=user)
    path = f"{ADMIN}/users/{account(client, user)['id']}"
    credentials = {"email": "user@example.com", "password": "correct horse"}

    assert client.post(f"{path}/deactivate", headers=admin).json()["is_active"] is False

    assert client.get("/api/v1/assessments", headers=user).status_code == 401
    assert client.post("/api/v1/auth/login", json=credentials).status_code == 403
    wrong = {**credentials, "password": "wrong password"}
    assert client.post("/api/v1/auth/login", json=wrong).status_code == 401

    assert client.post(f"{path}/activate", headers=admin).json()["is_active"] is True
    assert client.post("/api/v1/auth/login", json=credentials).status_code == 200
    assert len(client.get("/api/v1/assessments", headers=user).json()) == 1


def test_administrators_cannot_lock_themselves_out(client, admin):
    path = f"{ADMIN}/users/{account(client, admin)['id']}/deactivate"

    assert client.post(path, headers=admin).status_code == 409


def test_an_unknown_account_is_not_found(client, admin):
    assert client.post(f"{ADMIN}/users/unknown/deactivate", headers=admin).status_code == 404


def test_models_show_the_served_and_the_older_versions(client, sign_up, admin, settings):
    client.post("/api/v1/assessments", json=INPUT, headers=sign_up())
    with create_engine(settings.database_url).begin() as connection:
        connection.execute(
            text(
                "insert into model_versions"
                " (version, target, algorithm, training_data, metrics, trained_at)"
                " values ('0.1.0', 'cvd', 'logistic_regression', 'Cleveland',"
                " '{\"roc_auc\": 0.8}', '2026-01-01 00:00:00')"
            )
        )

    rows = client.get(f"{ADMIN}/models", headers=admin).json()

    assert [(row["version"], row["target"], row["is_current"], row["results"]) for row in rows] == [
        ("0.4.0", "cvd", True, 1),
        ("0.4.0", "t2d", True, 1),
        ("0.4.0", "ckd", True, 1),
        ("0.4.0", "fld", True, 1),
        ("0.1.0", "cvd", False, 0),
    ]
    assert rows[0]["metrics"]["roc_auc"] == 0.8378


def test_the_role_can_be_taken_back(client, admin, settings):
    with Session(create_engine(settings.database_url)) as session:
        assert set_role(session, "admin@example.com", "user")
        assert not set_role(session, "nobody@example.com", "admin")

    assert client.get(f"{ADMIN}/users", headers=admin).status_code == 403
