import json

import pytest

from app.services import cache


@pytest.fixture
def redis(monkeypatch):
    """A tiny in-memory stand-in for the Upstash REST API."""
    store: dict[str, str] = {}

    class R:
        def __init__(self, result):
            self.result = result

        def raise_for_status(self):
            pass

        def json(self):
            return {"result": self.result}

    def post(url, json, headers, timeout):
        name, key, *rest = json
        if name == "GET":
            return R(store.get(key))
        if name == "SET":
            store[key] = rest[0]
            return R("OK")
        return R(int(store.pop(key, None) is not None))

    monkeypatch.setenv("UPSTASH_REDIS_REST_URL", "https://redis.example")
    monkeypatch.setenv("UPSTASH_REDIS_REST_TOKEN", "t")
    monkeypatch.setattr(cache.httpx, "post", post)
    monkeypatch.setattr(cache, "_down_until", 0.0)
    return store


def test_second_read_comes_from_redis(redis):
    calls = []
    load = lambda: calls.append(1) or {"a": 1}
    assert cache.cached("k", 60, load) == {"a": 1}
    assert cache.cached("k", 60, load) == {"a": 1}
    assert len(calls) == 1 and json.loads(redis["k"]) == {"a": 1}


def test_forget_drops_the_value(redis):
    cache.cached("k", 60, lambda: "old")
    cache.forget("k")
    assert cache.cached("k", 60, lambda: "new") == "new"


def test_missing_rows_are_not_cached(redis):
    assert cache.cached("k", 60, lambda: None) is None
    assert redis == {}


def test_without_keys_it_reads_the_database(monkeypatch):
    monkeypatch.delenv("UPSTASH_REDIS_REST_URL", raising=False)
    monkeypatch.setattr(cache.httpx, "post", lambda *a, **k: pytest.fail("must not call Redis"))
    assert cache.cached("k", 60, lambda: 5) == 5


def test_redis_failure_does_not_fail_the_request(redis, monkeypatch):
    calls = []

    def boom(*a, **k):
        calls.append(1)
        raise RuntimeError("down")

    monkeypatch.setattr(cache.httpx, "post", boom)
    assert cache.cached("k", 60, lambda: 5) == 5
    cache.forget("k")
    assert len(calls) == 1  # left alone for a while instead of timing out every time
