"""Checks from time to time, inside the server, which reminders are due (FR-17)."""

import asyncio
import logging

from fastapi import FastAPI
from sqlalchemy.orm import Session

from app.services import push

logger = logging.getLogger("app.reminders")


def check(app: FastAPI) -> None:
    with Session(app.state.engine, expire_on_commit=False) as session:
        sent, failed = push.send_due(session, app.state.settings)
    if sent or failed:
        logger.info("Reminders: %d sent, %d failed", sent, failed)


async def run(app: FastAPI) -> None:
    while True:
        try:
            await asyncio.to_thread(check, app)
        except Exception:  # one failed check must not end the reminders
            logger.exception("The check of the reminders failed")
        await asyncio.sleep(app.state.settings.reminder_check_minutes * 60)
