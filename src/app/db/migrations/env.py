from alembic import context

from app.config import Settings
from app.db.models import Base
from app.db.session import build_engine

url = context.config.attributes.get("database_url") or Settings().database_url

with build_engine(url).connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
