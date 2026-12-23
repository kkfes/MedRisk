"""Configuration, read from the environment and the git-ignored .env file."""

import secrets
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_PATH = ROOT / "models" / "risk_model.json"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ROOT / ".env", extra="ignore", protected_namespaces=()
    )

    database_url: str = f"sqlite:///{(ROOT / 'medrisk.db').as_posix()}"
    # Without a configured secret every start creates a new one: sign-ins end with a restart.
    jwt_secret: SecretStr = Field(default_factory=lambda: SecretStr(secrets.token_urlsafe(48)))
    access_token_expire_minutes: int = Field(default=30, ge=1, le=30)  # NFR-03
    ml_model_path: Path = DEFAULT_MODEL_PATH
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    @field_validator("jwt_secret")
    @classmethod
    def refuse_weak_secret(cls, value: SecretStr) -> SecretStr:
        text = value.get_secret_value()
        if len(text) < 32 or text.startswith("change-me"):
            raise ValueError(
                "JWT_SECRET must be a random value of at least 32 characters, see .env.example"
            )
        return value

    @field_validator("ml_model_path")
    @classmethod
    def resolve_model_path(cls, value: Path) -> Path:
        return value if value.is_absolute() else ROOT / value
