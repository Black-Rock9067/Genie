import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.api.deps import current_user, get_db, get_http
from app.core.auth import AuthUser
from app.core.config import Settings, get_settings
from app.main import create_app


class FakeDB:
    """In-memory stand-in for app.db.postgrest.Database (same method names and filter syntax)."""

    def __init__(self):
        self.t: dict[str, list[dict]] = {}

    @staticmethod
    def _match(row, where):
        for col, f in (where or {}).items():
            op, _, val = f.partition(".")
            cur = row.get(col)
            if op == "eq" and str(cur) != val:
                return False
            if op == "gte" and not (cur is not None and str(cur) >= val):
                return False
        return True

    def _rows(self, table, where=None):
        return [r for r in self.t.get(table, []) if self._match(r, where)]

    async def select(self, table, *, columns="*", where=None, order=None, limit=None):
        rows = self._rows(table, where)
        if order and order.endswith(".desc"):
            rows = list(reversed(rows))
        return [dict(r) for r in rows[:limit]]

    async def one(self, table, *, columns="*", where=None):
        rows = await self.select(table, where=where, limit=1)
        return rows[0] if rows else None

    async def count(self, table, *, where=None):
        return len(self._rows(table, where))

    async def insert(self, table, rows):
        self.t.setdefault(table, []).extend([rows] if isinstance(rows, dict) else rows)

    async def upsert_ignore(self, table, row, *, on_conflict):
        keys = on_conflict.split(",")
        if not any(all(r.get(k) == row.get(k) for k in keys) for r in self.t.get(table, [])):
            row = {"created_at": "2999-01-01T00:00:00+00:00", **row}
            self.t.setdefault(table, []).append(row)

    async def update(self, table, values, *, where):
        for r in self._rows(table, where):
            r.update(values)


GROQ_CALLS: list[dict] = []


def _handler(request: httpx.Request) -> httpx.Response:
    url = str(request.url)
    if "supadata" in url:
        return httpx.Response(200, json={"lang": "en", "content": [
            {"text": "hello world", "offset": 0, "duration": 1000},
            {"text": "second line", "offset": 1000, "duration": 59_000},
        ]})
    if "oembed" in url:
        return httpx.Response(200, json={"title": "A Title"})
    if "groq" in url:
        GROQ_CALLS.append(json.loads(request.content))
        return httpx.Response(200, json={"choices": [{"message": {"content": "generated text"}}]})
    return httpx.Response(404)


@pytest.fixture
def settings():
    return Settings(
        _env_file=None, app_env="test", groq_api_key="g", transcript_api_key="t",
        razorpay_webhook_secret="whsec", razorpay_plan_id="plan_1",
    )


@pytest.fixture
def db():
    d = FakeDB()
    d.t["profiles"] = [{"id": "u1", "plan": "free", "razorpay_subscription_id": None}]
    return d


@pytest.fixture
def client(db, settings):
    GROQ_CALLS.clear()
    app = create_app()
    http = httpx.AsyncClient(transport=httpx.MockTransport(_handler))
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_http] = lambda: http
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[current_user] = lambda: AuthUser(id="u1", email="a@b.c")
    with TestClient(app) as c:
        yield c


@pytest.fixture
def anon_client(settings):
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    with TestClient(app) as c:
        yield c
