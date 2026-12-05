import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import chat, generate, health, process, razorpay
from app.core.config import get_settings
from app.core.errors import install_error_handlers
from app.db.postgrest import Database

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    async with httpx.AsyncClient(timeout=30) as client:
        app.state.http = client
        app.state.db = Database(client, settings.supabase_url, settings.supabase_service_role_key)
        yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="YouTube AI-Genie API", version="1.0.0", lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None, openapi_url=None if settings.is_production else "/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware, allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Authorization", "Content-Type"],
    )
    install_error_handlers(app)

    api = "/api"
    app.include_router(health.router, prefix=api)
    for module in (process, generate, chat, razorpay):
        app.include_router(module.router, prefix=api)
    return app


app = create_app()
