"""Stripe REST client and webhook signature check (no SDK). Server-only: the secret key never leaves the API."""

import hashlib
import hmac
import logging
import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.config import PRO_PRICE_USD, env
from app.core.errors import ApiError

log = logging.getLogger(__name__)

API = "https://api.stripe.com/v1"
TIMEOUT = httpx.Timeout(20.0, connect=5.0)
PRICE_CACHE_SECONDS = 600
WEBHOOK_TOLERANCE_SECONDS = 300


@dataclass(frozen=True)
class Keys:
    secret: str
    price_id: str


def keys() -> Keys:
    """Stripe credentials, or a 503 when any are missing."""
    secret, price_id = env("STRIPE_SECRET_KEY"), env("STRIPE_PRICE_ID")
    if not (secret and price_id):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    return Keys(secret, price_id)


def site_url() -> str:
    url = (env("SITE_URL") or "").rstrip("/")
    if not url:
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    return url


def _request(k: Keys, method: str, path: str, data: dict | None = None) -> dict[str, Any]:
    """One Stripe call (form-encoded, as Stripe expects). Reads are retried once; writes never are."""
    attempts = 2 if method == "GET" else 1
    for attempt in range(attempts):
        try:
            res = httpx.request(method, f"{API}{path}", auth=(k.secret, ""), data=data, timeout=TIMEOUT)
            if res.status_code >= 500 and attempt + 1 < attempts:
                time.sleep(0.5)
                continue
            res.raise_for_status()
            return res.json()
        except httpx.HTTPStatusError as e:
            log.error("Stripe %s %s failed: %s %s", method, path, e.response.status_code, e.response.text[:300])
            raise
        except httpx.TransportError:
            if attempt + 1 < attempts:
                time.sleep(0.5)
                continue
            log.exception("Stripe %s %s: network error", method, path)
            raise
    raise RuntimeError("unreachable")


def get(k: Keys, path: str) -> dict[str, Any]:
    return _request(k, "GET", path)


def post(k: Keys, path: str, data: dict) -> dict[str, Any]:
    return _request(k, "POST", path, data)


_price_checked: dict[str, float] = {}


def check_price(k: Keys) -> None:
    """Refuses checkout unless the Stripe price charges exactly what the site shows (US$5, monthly)."""
    if time.time() - _price_checked.get(k.price_id, 0) < PRICE_CACHE_SECONDS:
        return
    try:
        price = get(k, f"/prices/{k.price_id}")
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)
    recurring = price.get("recurring") or {}
    if not (
        price.get("active")
        and recurring.get("interval") == "month"
        and recurring.get("interval_count") == 1
        and price.get("currency") == "usd"
        and price.get("unit_amount") == PRO_PRICE_USD * 100
    ):
        log.error("Stripe price %s does not match the site price (US$%s/month)", k.price_id, PRO_PRICE_USD)
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    _price_checked[k.price_id] = time.time()


def valid_webhook_signature(raw: bytes, header: str, secret: str, now: float | None = None) -> bool:
    """Stripe-Signature: t=<unix>,v1=<hmac-sha256 of "<t>.<raw body>">. Rejects stale timestamps (replays)."""
    parts: dict[str, list[str]] = {}
    for item in header.split(","):
        key, _, value = item.strip().partition("=")
        parts.setdefault(key, []).append(value)
    try:
        timestamp = int(parts.get("t", [""])[0])
    except ValueError:
        return False
    if abs((now if now is not None else time.time()) - timestamp) > WEBHOOK_TOLERANCE_SECONDS:
        return False
    expected = hmac.new(secret.encode(), f"{timestamp}.".encode() + raw, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(expected, sig) for sig in parts.get("v1", []))
