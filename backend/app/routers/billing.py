"""Razorpay subscriptions: POST /api/razorpay/subscribe, /verify, /cancel and /webhook.

Money rules:
- Credits are granted only for a captured ₹299 payment, keyed by its payment id (grant_credits),
  so the checkout confirmation (/verify) and the webhook can both run without granting twice.
- The webhook is the source of truth for renewals, failed renewals and the end of a subscription.
- Checkout only starts while PAYMENTS_ENABLED is on and the Razorpay plan matches the site's price.
"""

import json
import logging
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.config import PRO_MONTHLY_CREDITS, PRO_PRICE_INR, env, payments_enabled
from app.core.db import admin, maybe_one
from app.core.errors import ApiError
from app.core.security import CurrentUser
from app.schemas import VerifyBody
from app.services import razorpay as rzp

log = logging.getLogger(__name__)
router = APIRouter(prefix="/razorpay")

PRO_AMOUNT_PAISE = PRO_PRICE_INR * 100
CHARGED = "subscription.charged"  # the only event that grants credits
STATUS_ONLY = {"subscription.authenticated", "subscription.activated", "subscription.pending"}
DOWNGRADE = {"subscription.cancelled", "subscription.completed", "subscription.halted", "subscription.expired"}
PROFILE_COLUMNS = "plan,credits,razorpay_subscription_id,subscription_status,cancel_at_period_end,current_period_end"


def _profile(user_id: str) -> dict:
    return maybe_one(admin().table("profiles").select(PROFILE_COLUMNS).eq("id", user_id)) or {}


def _iso(unix_seconds) -> str | None:
    if not isinstance(unix_seconds, (int, float)) or unix_seconds <= 0:
        return None
    return datetime.fromtimestamp(unix_seconds, tz=timezone.utc).isoformat()


def _paid_in_full(payment: dict) -> bool:
    return payment.get("amount") == PRO_AMOUNT_PAISE and payment.get("currency") == "INR"


def _notes(sub: dict) -> dict:
    return sub.get("notes") if isinstance(sub.get("notes"), dict) else {}


@router.post("/subscribe")
def subscribe(user: CurrentUser):
    if not payments_enabled():
        raise ApiError("BAD_REQUEST", "Paid plans aren't open yet. youtube-bot is free while we launch.", 403)
    k = rzp.keys()
    rzp.check_plan(k)

    row = _profile(user.id)
    if row.get("plan") == "pro":
        raise ApiError("BAD_REQUEST", "You're already on Pro.", 409)

    # Reuse this user's unpaid checkout instead of leaving a trail of abandoned subscriptions.
    subscription_id = None
    existing = row.get("razorpay_subscription_id")
    if existing:
        try:
            sub = rzp.get(k, f"/subscriptions/{existing}")
            if sub.get("status") == "created" and sub.get("plan_id") == k.plan_id and _notes(sub).get("user_id") == user.id:
                subscription_id = existing
        except httpx.HTTPError:
            pass  # make a fresh one

    if not subscription_id:
        try:
            sub = rzp.post(
                k,
                "/subscriptions",
                {
                    "plan_id": k.plan_id,
                    "total_count": 120,  # up to 10 years of monthly billing; cancel any time
                    "customer_notify": 1,
                    "notes": {"user_id": user.id},
                },
            )
            subscription_id = sub["id"]
        except (httpx.HTTPError, KeyError, ValueError):
            raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)
        admin().table("profiles").update(
            {"razorpay_subscription_id": subscription_id, "subscription_status": "created", "cancel_at_period_end": False}
        ).eq("id", user.id).execute()

    # Only the public key id goes to the browser.
    return {"subscriptionId": subscription_id, "keyId": k.key_id, "email": user.email}


@router.post("/verify")
def verify(body: VerifyBody, user: CurrentUser):
    """Confirms a finished checkout right away, so the user doesn't wait for the webhook."""
    k = rzp.keys()
    if not rzp.valid_checkout_signature(
        body.razorpay_payment_id, body.razorpay_subscription_id, body.razorpay_signature, k.key_secret
    ):
        raise ApiError("BAD_REQUEST", "We couldn't verify this payment. If you were charged, contact support.", 400)

    row = _profile(user.id)
    if row.get("razorpay_subscription_id") != body.razorpay_subscription_id:
        raise ApiError("BAD_REQUEST", "This payment doesn't belong to your account.", 400)

    try:
        sub = rzp.get(k, f"/subscriptions/{body.razorpay_subscription_id}")
        payment = rzp.get(k, f"/payments/{body.razorpay_payment_id}")
    except httpx.HTTPError:
        raise ApiError(
            "UPSTREAM", "We couldn't confirm your payment yet. Check back in a few minutes before paying again.", 502
        )

    if _notes(sub).get("user_id") != user.id or sub.get("plan_id") != k.plan_id:
        raise ApiError("BAD_REQUEST", "This payment doesn't belong to your account.", 400)
    if payment.get("status") != "captured" or not _paid_in_full(payment):
        # Authorized but not captured yet, or not the full amount: the webhook settles it.
        log.warning("Verify: payment %s not settled (status=%s)", body.razorpay_payment_id, payment.get("status"))
        return JSONResponse({"status": "processing"}, status_code=202)

    _grant(sub, body.razorpay_payment_id, user.id)
    row = _profile(user.id)
    return {"status": "active", "plan": row.get("plan", "pro"), "credits": row.get("credits", PRO_MONTHLY_CREDITS)}


@router.post("/cancel")
def cancel(user: CurrentUser):
    # No PAYMENTS_ENABLED check: a subscriber must always be able to cancel.
    k = rzp.keys()
    row = _profile(user.id)
    if row.get("plan") != "pro" or not row.get("razorpay_subscription_id"):
        raise ApiError("BAD_REQUEST", "You don't have an active subscription.", 409)
    if row.get("cancel_at_period_end"):
        return {"ok": True, "endsAt": row.get("current_period_end")}

    try:
        # Access continues to the end of the paid period; the webhook downgrades the plan then.
        sub = rzp.post(k, f"/subscriptions/{row['razorpay_subscription_id']}/cancel", {"cancel_at_cycle_end": 1})
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "Couldn't cancel. It may already be scheduled; otherwise try again.", 502)

    ends_at = _iso(sub.get("current_end")) or row.get("current_period_end")
    admin().table("profiles").update({"cancel_at_period_end": True, "current_period_end": ends_at}).eq(
        "id", user.id
    ).execute()
    return {"ok": True, "endsAt": ends_at}


def _grant(sub: dict, payment_id: str, user_id: str | None) -> None:
    """Pro plan + monthly credits for one payment (idempotent by payment id), then the renewal date."""
    admin().rpc(
        "grant_credits",
        {
            "p_payment_id": payment_id,
            "p_subscription_id": sub["id"],
            "p_user_id": user_id,
            "p_credits": PRO_MONTHLY_CREDITS,
        },
    ).execute()
    fields = {"subscription_status": "active"}
    if _iso(sub.get("current_end")):
        fields["current_period_end"] = _iso(sub.get("current_end"))
    admin().table("profiles").update(fields).eq("razorpay_subscription_id", sub["id"]).execute()


def _apply_charge(sub: dict, payment: dict) -> None:
    _grant(sub, payment["id"], _notes(sub).get("user_id"))


def _apply_status(sub: dict) -> None:
    admin().table("profiles").update({"subscription_status": sub.get("status")}).eq(
        "razorpay_subscription_id", sub["id"]
    ).execute()


def _apply_downgrade(sub: dict) -> None:
    # Only the subscription currently on a Pro profile: an unpaid checkout that expires
    # must not wipe a free user's credits.
    query = admin().table("profiles").update({"plan": "free", "credits": 0, "cancel_at_period_end": False})
    query.eq("razorpay_subscription_id", sub["id"]).eq("plan", "pro").execute()
    _apply_status(sub)


def _seen(event_id: str) -> bool:
    return bool(maybe_one(admin().table("payment_events").select("event_id").eq("event_id", event_id)))


def _record(event_id: str, event: str, sub_id: str | None, payment_id: str | None) -> None:
    admin().table("payment_events").upsert(
        {"event_id": event_id, "event": event, "subscription_id": sub_id, "payment_id": payment_id},
        on_conflict="event_id",
        ignore_duplicates=True,
    ).execute()


@router.post("/webhook")
async def webhook(request: Request):
    secret = env("RAZORPAY_WEBHOOK_SECRET")
    if not secret:
        return JSONResponse({"error": "Webhook not configured"}, status_code=503)

    # Signature is computed over the raw body, so verify before parsing.
    raw = await request.body()
    if not rzp.valid_webhook_signature(raw, request.headers.get("x-razorpay-signature") or "", secret):
        return JSONResponse({"error": "Invalid signature"}, status_code=400)

    try:
        event = json.loads(raw)
    except ValueError:
        return JSONResponse({"error": "Invalid JSON"}, status_code=400)

    name = event.get("event")
    sub = (((event.get("payload") or {}).get("subscription") or {}).get("entity")) or None
    payment = (((event.get("payload") or {}).get("payment") or {}).get("entity")) or {}
    if not sub or not sub.get("id") or name not in ({CHARGED} | STATUS_ONLY | DOWNGRADE):
        return {"ok": True, "ignored": True}
    if name == CHARGED and not payment.get("id"):
        return {"ok": True, "ignored": True}

    # Ignore subscriptions that aren't for our Pro plan.
    plan_id = env("RAZORPAY_PLAN_ID")
    if plan_id and sub.get("plan_id") and sub["plan_id"] != plan_id:
        return {"ok": True, "ignored": True}

    # Razorpay retries deliveries; each event id is applied once.
    event_id = request.headers.get("x-razorpay-event-id") or ""
    try:
        if event_id and await run_in_threadpool(_seen, event_id):
            return {"ok": True, "duplicate": True}

        if name == CHARGED:
            if _paid_in_full(payment):
                await run_in_threadpool(_apply_charge, sub, payment)
            else:
                log.error(
                    "Webhook: payment %s of %s %s is not the Pro price; no credits granted",
                    payment.get("id"), payment.get("amount"), payment.get("currency"),
                )
        elif name in DOWNGRADE:
            await run_in_threadpool(_apply_downgrade, sub)
        else:
            await run_in_threadpool(_apply_status, sub)

        if event_id:
            await run_in_threadpool(_record, event_id, name, sub["id"], payment.get("id"))
    except Exception:
        log.exception("Webhook DB update failed")
        return JSONResponse({"error": "DB error"}, status_code=500)  # Razorpay will retry
    return {"ok": True}
