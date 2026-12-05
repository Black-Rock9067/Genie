import hashlib
import hmac
import logging

import httpx

from app.core.config import Settings
from app.core.errors import ApiError
from app.db.postgrest import Database, eq

log = logging.getLogger("app.billing")

UPGRADE = {"subscription.activated", "subscription.charged"}
DOWNGRADE = {"subscription.cancelled", "subscription.completed", "subscription.halted", "subscription.expired"}


def valid_signature(body: bytes, signature: str | None, secret: str) -> bool:
    if not signature or not secret:
        return False
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


async def create_subscription(client: httpx.AsyncClient, settings: Settings, user_id: str) -> str:
    try:
        r = await client.post(
            "https://api.razorpay.com/v1/subscriptions",
            auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
            json={
                "plan_id": settings.razorpay_plan_id,
                "total_count": 120,  # up to 10 years of monthly billing; cancel any time
                "customer_notify": 1,
                "notes": {"user_id": user_id},
            },
            timeout=20,
        )
        r.raise_for_status()
        return r.json()["id"]
    except (httpx.HTTPError, KeyError, ValueError) as e:
        log.error("Razorpay create subscription failed: %s", e)
        raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)


async def apply_webhook_event(db: Database, settings: Settings, event: dict) -> str:
    """Applies a verified Razorpay event. Returns 'ok' or 'ignored'. Safe to run repeatedly (idempotent)."""
    name = event.get("event", "")
    upgrade, downgrade = name in UPGRADE, name in DOWNGRADE
    sub = ((event.get("payload") or {}).get("subscription") or {}).get("entity")
    if not sub or not (upgrade or downgrade):
        return "ignored"

    # Ignore subscriptions that aren't for our Pro plan.
    if settings.razorpay_plan_id and sub.get("plan_id") and sub["plan_id"] != settings.razorpay_plan_id:
        return "ignored"

    notes = sub.get("notes")
    user_id = notes.get("user_id") if isinstance(notes, dict) else None
    sub_id = sub["id"]

    if upgrade:
        values = {"plan": "pro", "razorpay_subscription_id": sub_id}
        where = {"id": eq(user_id)} if user_id else {"razorpay_subscription_id": eq(sub_id)}
    else:
        # A downgrade must only apply to the subscription currently on the profile.
        values = {"plan": "free"}
        where = {"razorpay_subscription_id": eq(sub_id)}
        if user_id:
            where["id"] = eq(user_id)

    await db.update("profiles", values, where=where)
    return "ok"
