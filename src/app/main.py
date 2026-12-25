"""Entry point: uvicorn app.main:create_app --factory"""

import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import reminders
from app.api import (
    accounts,
    admin,
    assessments,
    fhir,
    lab_connection,
    lab_reports,
    push,
    service,
)
from app.config import Settings
from app.db.session import build_engine
from app.ml.bundle import load_bundle


def validation_error(request: Request, error: RequestValidationError) -> JSONResponse:
    """The default answer without the submitted values: no passwords or health data in it."""
    if request.url.path.startswith(fhir.router.prefix):
        return fhir.invalid_request(error)
    detail = [{key: item[key] for key in ("type", "loc", "msg")} for item in error.errors()]
    return JSONResponse({"detail": detail}, status_code=422)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    if not app.state.settings.reminder_check_minutes:
        yield
        return
    task = asyncio.create_task(reminders.run(app))
    yield
    task.cancel()
    with suppress(asyncio.CancelledError):
        await task


def create_app(settings: Settings | None = None) -> FastAPI:
    logging.basicConfig(level=logging.INFO)
    settings = settings or Settings()
    app = FastAPI(
        title="MedRisk API",
        version="0.1.0",
        description="Explained cardiometabolic risk estimates. Not a diagnosis.",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.bundle = load_bundle(settings.ml_model_path)
    app.state.engine = build_engine(settings.database_url)
    app.add_exception_handler(RequestValidationError, validation_error)
    app.add_exception_handler(fhir.FhirError, fhir.error_response)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Retry-After"],
    )
    for module in (service, accounts, assessments, lab_reports, lab_connection, fhir, push, admin):
        app.include_router(module.router)
    return app
