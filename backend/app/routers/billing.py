"""Razorpay: POST /api/razorpay/subscribe and POST /api/razorpay/webhook."""

import hashlib
import hmac
import json
import logging

import httpx
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.config import env
from app.core.db import admin, get_plan
from app.core.errors import ApiError
from app.core.security import CurrentUser

log = logging.getLogger(__name__)
router = APIRouter(prefix="/razorpay")

UPGRADE = {"subscription.activated", "subscription.charged"}
DOWNGRADE = {"subscription.cancelled", "subscription.completed", "subscription.halted", "subscription.expired"}


@router.post("/subscribe")
def subscribe(user: CurrentUser):
    key_id = env("RAZORPAY_KEY_ID")
    key_secret = env("RAZORPAY_KEY_SECRET")
    plan_id = env("RAZORPAY_PLAN_ID")
    if not (key_id and key_secret and plan_id):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    if get_plan(user.id) == "pro":
        raise ApiError("BAD_REQUEST", "You're already on Pro.", 409)

    try:
        res = httpx.post(
            "https://api.razorpay.com/v1/subscriptions",
            auth=(key_id, key_secret),
            json={
                "plan_id": plan_id,
                "total_count": 120,  # up to 10 years of monthly billing; cancel any time
                "customer_notify": 1,
                "notes": {"user_id": user.id},
            },
            timeout=20,
        )
        res.raise_for_status()
        subscription_id = res.json()["id"]
    except (httpx.HTTPError, KeyError, ValueError):
        log.exception("Razorpay create subscription failed")
        raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)

    admin().table("profiles").update({"razorpay_subscription_id": subscription_id}).eq("id", user.id).execute()

    # Only the public key id goes to the browser.
    return {"subscriptionId": subscription_id, "keyId": key_id, "email": user.email}


def _apply_subscription_event(sub: dict, upgrade: bool) -> None:
    notes = sub.get("notes") if isinstance(sub.get("notes"), dict) else {}
    user_id = notes.get("user_id")
    values = {"plan": "pro", "razorpay_subscription_id": sub["id"]} if upgrade else {"plan": "free"}

    # Match on the user id we put in notes, or on the subscription id we saved at checkout.
    query = admin().table("profiles").update(values)
    query = query.eq("id", user_id) if user_id else query.eq("razorpay_subscription_id", sub["id"])
    # A downgrade must only apply to the subscription that is currently on the profile.
    if not upgrade:
        query = query.eq("razorpay_subscription_id", sub["id"])
    query.execute()


@router.post("/webhook")
async def webhook(request: Request):
    secret = env("RAZORPAY_WEBHOOK_SECRET")
    if not secret:
        return JSONResponse({"error": "Webhook not configured"}, status_code=503)

    # Signature is computed over the raw body, so verify before parsing.
    raw = await request.body()
    signature = request.headers.get("x-razorpay-signature") or ""
    expected = hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        return JSONResponse({"error": "Invalid signature"}, status_code=400)

    try:
        event = json.loads(raw)
    except ValueError:
        return JSONResponse({"error": "Invalid JSON"}, status_code=400)

    sub = (((event.get("payload") or {}).get("subscription") or {}).get("entity")) or None
    upgrade = event.get("event") in UPGRADE
    downgrade = event.get("event") in DOWNGRADE
    if not sub or not sub.get("id") or not (upgrade or downgrade):
        return {"ok": True, "ignored": True}

    # Ignore subscriptions that aren't for our Pro plan.
    plan_id = env("RAZORPAY_PLAN_ID")
    if plan_id and sub.get("plan_id") and sub["plan_id"] != plan_id:
        return {"ok": True, "ignored": True}

    try:
        await run_in_threadpool(_apply_subscription_event, sub, upgrade)
    except Exception:
        log.exception("Webhook DB update failed")
        return JSONResponse({"error": "DB error"}, status_code=500)  # Razorpay will retry
    return {"ok": True}
