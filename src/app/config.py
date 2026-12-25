"""Configuration, read from the environment and the git-ignored .env file."""

import secrets
from pathlib import Path
from typing import Literal, Self

from pydantic import Field, SecretStr, field_validator, model_validator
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

    # Outgoing mail. Without a host the server sends no letters and says so.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_security: Literal["starttls", "tls", "none"] = "starttls"
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    mail_from: str = ""
    # Where the links in the letters lead.
    site_url: str = "http://localhost:5173"

    # The test laboratory sends results with this key (FR-31). Empty: it is not connected.
    lab_api_key: SecretStr = SecretStr("")

    # How often the server looks for reminders to send. 0 turns them off.
    reminder_check_minutes: int = Field(default=60, ge=0)

    @property
    def mail_sender(self) -> str:
        return self.mail_from or self.smtp_user or "medrisk@localhost"

    @model_validator(mode="after")
    def refuse_open_mail_password(self) -> Self:
        if self.smtp_user and self.smtp_security == "none":
            raise ValueError("SMTP_SECURITY must be starttls or tls when SMTP_USER is set")
        return self

    @field_validator("jwt_secret")
    @classmethod
    def refuse_weak_secret(cls, value: SecretStr) -> SecretStr:
        text = value.get_secret_value()
        if len(text) < 32 or text.startswith("change-me"):
            raise ValueError(
                "JWT_SECRET must be a random value of at least 32 characters, see .env.example"
            )
        return value

    @field_validator("lab_api_key")
    @classmethod
    def refuse_weak_lab_key(cls, value: SecretStr) -> SecretStr:
        text = value.get_secret_value()
        if text and (len(text) < 32 or text.startswith("change-me")):
            raise ValueError("LAB_API_KEY must be a random value of at least 32 characters")
        return value

    @field_validator("ml_model_path")
    @classmethod
    def resolve_model_path(cls, value: Path) -> Path:
        return value if value.is_absolute() else ROOT / value
