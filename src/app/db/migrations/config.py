from pathlib import Path

from alembic.config import Config

SRC = Path(__file__).resolve().parents[3]


def alembic_config(database_url: str) -> Config:
    config = Config(SRC / "alembic.ini")
    config.attributes["database_url"] = database_url
    return config
