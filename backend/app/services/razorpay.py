"""Razorpay REST client and signature checks. Server-only: the key secret never leaves the API."""

import hashlib
import hmac
import logging
import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.config import PRO_PRICE_INR, env
from app.core.errors import ApiError

log = logging.getLogger(__name__)

API = "https://api.razorpay.com/v1"
TIMEOUT = httpx.Timeout(20.0, connect=5.0)
PLAN_CACHE_SECONDS = 600


@dataclass(frozen=True)
class Keys:
    key_id: str
    key_secret: str
    plan_id: str

    @property
    def test_mode(self) -> bool:
        return self.key_id.startswith("rzp_test_")


def keys() -> Keys:
    """Razorpay credentials, or a 503 when any are missing."""
    key_id, key_secret, plan_id = env("RAZORPAY_KEY_ID"), env("RAZORPAY_KEY_SECRET"), env("RAZORPAY_PLAN_ID")
    if not (key_id and key_secret and plan_id):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    return Keys(key_id, key_secret, plan_id)


def _request(k: Keys, method: str, path: str, json: dict | None = None) -> dict[str, Any]:
    """One Razorpay call. Reads (GET) are retried once on a network error or 5xx; writes never are,
    so a slow response can't create two subscriptions."""
    attempts = 2 if method == "GET" else 1
    for attempt in range(attempts):
        try:
            res = httpx.request(method, f"{API}{path}", auth=(k.key_id, k.key_secret), json=json, timeout=TIMEOUT)
            if res.status_code >= 500 and attempt + 1 < attempts:
                time.sleep(0.5)
                continue
            res.raise_for_status()
            return res.json()
        except httpx.HTTPStatusError as e:
            # Log Razorpay's error code/description, never the credentials.
            log.error("Razorpay %s %s failed: %s %s", method, path, e.response.status_code, e.response.text[:300])
            raise
        except httpx.TransportError:
            if attempt + 1 < attempts:
                time.sleep(0.5)
                continue
            log.exception("Razorpay %s %s: network error", method, path)
            raise
    raise RuntimeError("unreachable")


def get(k: Keys, path: str) -> dict[str, Any]:
    return _request(k, "GET", path)


def post(k: Keys, path: str, json: dict) -> dict[str, Any]:
    return _request(k, "POST", path, json)


_plan_checked: dict[str, float] = {}


def check_plan(k: Keys) -> None:
    """Refuses checkout unless the Razorpay plan charges exactly what the site shows (₹299, monthly, INR).

    Stops a wrong plan id or an edited plan from charging customers a price the UI never showed.
    """
    checked_at = _plan_checked.get(k.plan_id)
    if checked_at and time.monotonic() - checked_at < PLAN_CACHE_SECONDS:
        return
    try:
        plan = get(k, f"/plans/{k.plan_id}")
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)
    item = plan.get("item") or {}
    ok = (
        plan.get("period") == "monthly"
        and plan.get("interval") == 1
        and item.get("currency") == "INR"
        and item.get("amount") == PRO_PRICE_INR * 100
    )
    if not ok:
        log.error(
            "Razorpay plan %s does not match the site price: period=%s interval=%s amount=%s currency=%s",
            k.plan_id, plan.get("period"), plan.get("interval"), item.get("amount"), item.get("currency"),
        )
        raise ApiError("UPSTREAM", "Payments are temporarily unavailable. Please try again later.", 503)
    _plan_checked[k.plan_id] = time.monotonic()


def valid_webhook_signature(raw: bytes, signature: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")


def valid_checkout_signature(payment_id: str, subscription_id: str, signature: str, key_secret: str) -> bool:
    """Checkout's handler signature for subscriptions: HMAC-SHA256(payment_id|subscription_id, key_secret)."""
    message = f"{payment_id}|{subscription_id}".encode()
    expected = hmac.new(key_secret.encode(), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")
