"""Optional Redis cache (Upstash REST API). Without keys, or on any Redis error, callers just read the database."""

import json
import logging
import os
import time
from typing import Callable, TypeVar

import httpx

log = logging.getLogger("api")
T = TypeVar("T")

VIDEO_TTL = 24 * 60 * 60  # a transcript never changes
OUTPUT_TTL = 5 * 60  # short, so a missed delete heals quickly
_RETRY_AFTER = 30  # seconds to leave Redis alone after it fails
_down_until = 0.0


def _command(*args: str | int) -> object:
    """Runs one Redis command. Returns None when Redis is not configured or unavailable."""
    global _down_until
    url = os.environ.get("UPSTASH_REDIS_REST_URL")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN")
    if not url or not token or time.monotonic() < _down_until:
        return None
    try:
        res = httpx.post(url, json=list(args), headers={"Authorization": f"Bearer {token}"}, timeout=1.0)
        res.raise_for_status()
        return res.json().get("result")
    except Exception:
        log.warning("Redis unavailable", exc_info=True)
        _down_until = time.monotonic() + _RETRY_AFTER
        return None


def cached(key: str, ttl: int, load: Callable[[], T | None]) -> T | None:
    """The cached value for key, else load() and remember it. Missing rows (None) are never cached."""
    hit = _command("GET", key)
    if isinstance(hit, str):
        try:
            return json.loads(hit)
        except ValueError:
            pass
    value = load()
    if value is not None:
        _command("SET", key, json.dumps(value), "EX", ttl)
    return value


def output_key(video_id: str, kind: str) -> str:
    return f"output:{video_id}:{kind}"


def forget(key: str) -> None:
    _command("DEL", key)
