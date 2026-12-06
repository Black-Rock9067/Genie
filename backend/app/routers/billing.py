"""Razorpay: POST /api/razorpay/subscribe, /cancel and /webhook."""

import hashlib
import hmac
import json
import logging

import httpx
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.config import PRO_MONTHLY_CREDITS, env
from app.core.db import admin, get_profile, maybe_one
from app.core.errors import ApiError
from app.core.security import CurrentUser

log = logging.getLogger(__name__)
router = APIRouter(prefix="/razorpay")

CHARGED = "subscription.charged"  # the only event that grants credits
DOWNGRADE = {"subscription.cancelled", "subscription.completed", "subscription.halted", "subscription.expired"}


@router.post("/subscribe")
def subscribe(user: CurrentUser):
    key_id = env("RAZORPAY_KEY_ID")
    key_secret = env("RAZORPAY_KEY_SECRET")
    plan_id = env("RAZORPAY_PLAN_ID")
    if not (key_id and key_secret and plan_id):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    if get_profile(user.id)[0] == "pro":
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


@router.post("/cancel")
def cancel(user: CurrentUser):
    key_id = env("RAZORPAY_KEY_ID")
    key_secret = env("RAZORPAY_KEY_SECRET")
    if not (key_id and key_secret):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    row = maybe_one(admin().table("profiles").select("plan,razorpay_subscription_id").eq("id", user.id))
    if not row or row.get("plan") != "pro" or not row.get("razorpay_subscription_id"):
        raise ApiError("BAD_REQUEST", "You don't have an active subscription.", 409)

    try:
        # Access continues to the end of the paid period; the webhook downgrades the plan then.
        httpx.post(
            f"https://api.razorpay.com/v1/subscriptions/{row['razorpay_subscription_id']}/cancel",
            auth=(key_id, key_secret),
            json={"cancel_at_cycle_end": 1},
            timeout=20,
        ).raise_for_status()
    except httpx.HTTPError:
        log.exception("Razorpay cancel subscription failed")
        raise ApiError("UPSTREAM", "Couldn't cancel. It may already be scheduled; otherwise try again.", 502)
    return {"ok": True}


def _apply_charge(sub: dict, payment_id: str) -> None:
    notes = sub.get("notes") if isinstance(sub.get("notes"), dict) else {}
    admin().rpc(
        "grant_credits",
        {
            "p_payment_id": payment_id,
            "p_subscription_id": sub["id"],
            "p_user_id": notes.get("user_id"),
            "p_credits": PRO_MONTHLY_CREDITS,
        },
    ).execute()


def _apply_downgrade(sub: dict) -> None:
    # Only the subscription currently on a Pro profile: an unpaid checkout that expires
    # must not wipe a free user's credits.
    query = admin().table("profiles").update({"plan": "free", "credits": 0})
    query.eq("razorpay_subscription_id", sub["id"]).eq("plan", "pro").execute()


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
    payment = (((event.get("payload") or {}).get("payment") or {}).get("entity")) or {}
    charged = event.get("event") == CHARGED and bool(payment.get("id"))
    downgrade = event.get("event") in DOWNGRADE
    if not sub or not sub.get("id") or not (charged or downgrade):
        return {"ok": True, "ignored": True}

    # Ignore subscriptions that aren't for our Pro plan.
    plan_id = env("RAZORPAY_PLAN_ID")
    if plan_id and sub.get("plan_id") and sub["plan_id"] != plan_id:
        return {"ok": True, "ignored": True}

    try:
        if charged:
            await run_in_threadpool(_apply_charge, sub, payment["id"])
        else:
            await run_in_threadpool(_apply_downgrade, sub)
    except Exception:
        log.exception("Webhook DB update failed")
        return JSONResponse({"error": "DB error"}, status_code=500)  # Razorpay will retry
    return {"ok": True}
