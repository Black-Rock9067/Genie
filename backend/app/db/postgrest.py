"""Small async client for Supabase's PostgREST API (service role). Keeps SQL-ish logic out of routes."""
import logging
from typing import Any

import httpx

log = logging.getLogger("app.db")

Where = dict[str, str]


def eq(v: Any) -> str:
    return f"eq.{v}"


def gte(v: Any) -> str:
    return f"gte.{v}"


class DatabaseError(Exception):
    pass


class Database:
    def __init__(self, client: httpx.AsyncClient, url: str, service_key: str):
        self._c = client
        self._base = f"{url.rstrip('/')}/rest/v1"
        self._h = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}

    async def _request(self, method: str, table: str, *, params=None, json=None, headers=None) -> httpx.Response:
        try:
            r = await self._c.request(
                method, f"{self._base}/{table}", params=params, json=json, headers={**self._h, **(headers or {})}
            )
        except httpx.HTTPError as e:
            raise DatabaseError(f"{method} {table} failed: {e}") from e
        if r.status_code >= 400:
            raise DatabaseError(f"{method} {table} -> {r.status_code}: {r.text[:300]}")
        return r

    async def select(
        self, table: str, *, columns: str = "*", where: Where | None = None,
        order: str | None = None, limit: int | None = None,
    ) -> list[dict]:
        params: dict[str, str] = {"select": columns, **(where or {})}
        if order:
            params["order"] = order
        if limit:
            params["limit"] = str(limit)
        return (await self._request("GET", table, params=params)).json()

    async def one(self, table: str, *, columns: str = "*", where: Where | None = None) -> dict | None:
        rows = await self.select(table, columns=columns, where=where, limit=1)
        return rows[0] if rows else None

    async def count(self, table: str, *, where: Where | None = None) -> int:
        r = await self._request(
            "HEAD", table, params={"select": "id", **(where or {})}, headers={"Prefer": "count=exact"}
        )
        # content-range looks like "0-4/5" or "*/0"
        return int(r.headers.get("content-range", "*/0").split("/")[-1] or 0)

    async def insert(self, table: str, rows: dict | list[dict]) -> None:
        await self._request("POST", table, json=rows)

    async def upsert_ignore(self, table: str, row: dict, *, on_conflict: str) -> None:
        """Insert; silently skip if the unique key already exists (idempotent writes)."""
        await self._request(
            "POST", table, params={"on_conflict": on_conflict}, json=row,
            headers={"Prefer": "resolution=ignore-duplicates"},
        )

    async def update(self, table: str, values: dict, *, where: Where) -> None:
        await self._request("PATCH", table, params=where, json=values)
