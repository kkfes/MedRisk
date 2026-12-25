from collections.abc import Iterator

import pytest
from alembic import command
from fastapi.testclient import TestClient

from app.config import Settings
from app.db.migrations.config import alembic_config
from app.main import create_app

INPUT = {
    "age": 52,
    "sex": "female",
    "height_cm": 165,
    "weight_kg": 70,
    "systolic_bp": 142,
    "pulse": 72,
    "total_cholesterol": 5.9,
    "hdl_cholesterol": 1.1,
    "fasting_glucose": 6.4,
    "smoking_status": "former",
    "physical_activity_150min": "no",
    "diagnosed_hypertension": "yes",
    "diagnosed_diabetes": "no",
    "gestational_diabetes": "no",
    "family_diabetes": "yes",
    "family_heart": "yes",
}


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(
        _env_file=None,
        database_url=f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
        jwt_secret="test-secret-that-is-long-enough-for-hs256",
        reminder_check_minutes=0,
    )


@pytest.fixture
def client(settings) -> Iterator[TestClient]:
    command.upgrade(alembic_config(settings.database_url), "head")
    with TestClient(create_app(settings)) as test_client:
        yield test_client


@pytest.fixture
def sign_up(client):
    """Register an account and return its authorization header."""

    def register(email: str = "user@example.com") -> dict[str, str]:
        response = client.post(
            "/api/v1/auth/register", json={"email": email, "password": "correct horse"}
        )
        assert response.status_code == 201, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return register
