"""Deployment entrypoint (Vercel / any ASGI host): exposes the FastAPI `app`."""

from app.main import app  # noqa: F401
