import pytest
from pydantic import ValidationError

from app.config import DEFAULT_MODEL_PATH, Settings


def test_placeholder_secret_is_refused():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        Settings(_env_file=None, jwt_secret="change-me-to-a-random-secret")


def test_token_lifetime_is_limited_to_thirty_minutes():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, access_token_expire_minutes=31)


def test_relative_model_path_starts_at_the_repository_root(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)

    assert Settings(_env_file=None, ml_model_path="models/risk_model.json").ml_model_path == (
        DEFAULT_MODEL_PATH
    )


def test_a_mail_password_is_never_sent_without_encryption():
    with pytest.raises(ValidationError, match="SMTP_SECURITY"):
        Settings(_env_file=None, smtp_user="name@example.com", smtp_security="none")
