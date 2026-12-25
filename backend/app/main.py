"""youtube-bot API (FastAPI) application factory."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core import config  # noqa: F401  (loads env before anything reads it)
from app.core.errors import ApiError
from app.routers import billing, chat, health, stripe_billing, videos

log = logging.getLogger("api")


def _error(code: str, message: str, status: int) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status)


def create_app() -> FastAPI:
    app = FastAPI(title="youtube-bot API", docs_url=None, redoc_url=None, openapi_url=None)

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, e: ApiError):
        return _error(e.code, e.message, e.status)

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, __: RequestValidationError):
        return _error("BAD_REQUEST", "Invalid request. Please check your input.", 400)

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, e: Exception):
        log.exception("Unhandled API error", exc_info=e)
        return _error("SERVER", "Something went wrong on our side. Please try again.", 500)

    for r in (health.router, videos.router, chat.router, billing.router, stripe_billing.router):
        app.include_router(r, prefix="/api")
    return app


app = create_app()
