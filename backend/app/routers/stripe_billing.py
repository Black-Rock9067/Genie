"""Stripe subscriptions for customers outside India: POST /api/stripe/checkout, /cancel and /webhook.

Same money rules as Razorpay (billing.py):
- Credits are granted only for a paid US$5 invoice, keyed by invoice id (grant_credits_stripe),
  so a retried webhook never grants twice.
- The webhook is the source of truth for renewals, failed renewals and the end of a subscription.
- Checkout only starts while PAYMENTS_ENABLED is on and the Stripe price matches the site's price.
"""

import json
import logging
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.config import PRO_MONTHLY_CREDITS, PRO_PRICE_USD, env, payments_enabled
from app.core.db import admin, maybe_one
from app.core.errors import ApiError
from app.core.security import CurrentUser
from app.services import stripe as stripe_api

log = logging.getLogger(__name__)
router = APIRouter(prefix="/stripe")

PRO_AMOUNT_CENTS = PRO_PRICE_USD * 100
HANDLED = {
    "checkout.session.completed",
    "invoice.paid",
    "customer.subscription.updated",
    "customer.subscription.deleted",
}
ENDED = {"canceled", "unpaid", "incomplete_expired"}
PROFILE_COLUMNS = "plan,stripe_customer_id,stripe_subscription_id,cancel_at_period_end,current_period_end"


def _profile(user_id: str) -> dict:
    return maybe_one(admin().table("profiles").select(PROFILE_COLUMNS).eq("id", user_id)) or {}


def _iso(unix_seconds) -> str | None:
    if not isinstance(unix_seconds, (int, float)) or unix_seconds <= 0:
        return None
    return datetime.fromtimestamp(unix_seconds, tz=timezone.utc).isoformat()


def _period_end(sub: dict) -> str | None:
    """Newer Stripe API versions keep the period on the subscription item, older ones on the subscription."""
    items = (sub.get("items") or {}).get("data") or []
    return _iso(sub.get("current_period_end")) or (_iso(items[0].get("current_period_end")) if items else None)


@router.post("/checkout")
def checkout(user: CurrentUser):
    if not payments_enabled():
        raise ApiError("BAD_REQUEST", "Paid plans aren't open yet. youtube-bot is free while we launch.", 403)
    k = stripe_api.keys()
    site = stripe_api.site_url()
    stripe_api.check_price(k)

    row = _profile(user.id)
    if row.get("plan") == "pro":
        raise ApiError("BAD_REQUEST", "You're already on Pro.", 409)

    form = {
        "mode": "subscription",
        "line_items[0][price]": k.price_id,
        "line_items[0][quantity]": "1",
        "client_reference_id": user.id,
        "metadata[user_id]": user.id,
        "subscription_data[metadata][user_id]": user.id,
        "success_url": f"{site}/dashboard?upgraded=1",
        "cancel_url": f"{site}/pricing",
    }
    if row.get("stripe_customer_id"):
        form["customer"] = row["stripe_customer_id"]
    elif user.email:
        form["customer_email"] = user.email
    try:
        session = stripe_api.post(k, "/checkout/sessions", form)
        return {"url": session["url"]}
    except (httpx.HTTPError, KeyError, ValueError):
        raise ApiError("UPSTREAM", "Couldn't start checkout. Please try again.", 502)


@router.post("/cancel")
def cancel(user: CurrentUser):
    # No PAYMENTS_ENABLED check: a subscriber must always be able to cancel.
    k = stripe_api.keys()
    row = _profile(user.id)
    if row.get("plan") != "pro" or not row.get("stripe_subscription_id"):
        raise ApiError("BAD_REQUEST", "You don't have an active subscription.", 409)
    if row.get("cancel_at_period_end"):
        return {"ok": True, "endsAt": row.get("current_period_end")}
    try:
        # Access continues to the end of the paid period; the webhook downgrades the plan then.
        sub = stripe_api.post(k, f"/subscriptions/{row['stripe_subscription_id']}", {"cancel_at_period_end": "true"})
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "Couldn't cancel. It may already be scheduled; otherwise try again.", 502)
    ends_at = _period_end(sub) or row.get("current_period_end")
    admin().table("profiles").update({"cancel_at_period_end": True, "current_period_end": ends_at}).eq(
        "id", user.id
    ).execute()
    return {"ok": True, "endsAt": ends_at}


def _invoice_subscription_id(invoice: dict) -> str | None:
    details = (invoice.get("parent") or {}).get("subscription_details") or {}
    return invoice.get("subscription") or details.get("subscription")


def _invoice_user_id(invoice: dict, sub_id: str) -> str | None:
    """Who the invoice is for: the user id stamped on the subscription at checkout, else the linked profile."""
    details = (invoice.get("parent") or {}).get("subscription_details") or invoice.get("subscription_details") or {}
    user_id = (details.get("metadata") or {}).get("user_id")
    if user_id:
        return user_id
    row = maybe_one(admin().table("profiles").select("id").eq("stripe_subscription_id", sub_id))
    return row["id"] if row else None


def _apply_checkout(session: dict) -> None:
    """Links the Stripe customer and subscription to the user. Credits come from the paid invoice, not from here."""
    user_id, sub_id = session.get("client_reference_id"), session.get("subscription")
    if session.get("mode") != "subscription" or not user_id or not sub_id:
        return
    admin().table("profiles").update(
        {"stripe_customer_id": session.get("customer"), "stripe_subscription_id": sub_id}
    ).eq("id", user_id).execute()


def _apply_invoice(invoice: dict) -> None:
    sub_id = _invoice_subscription_id(invoice)
    if not sub_id:
        return
    if invoice.get("currency") != "usd" or invoice.get("amount_paid") != PRO_AMOUNT_CENTS:
        log.error(
            "Webhook: invoice %s of %s %s is not the Pro price; no credits granted",
            invoice.get("id"), invoice.get("amount_paid"), invoice.get("currency"),
        )
        return
    admin().rpc(
        "grant_credits_stripe",
        {
            "p_payment_id": invoice["id"],
            "p_subscription_id": sub_id,
            "p_customer_id": invoice.get("customer"),
            "p_user_id": _invoice_user_id(invoice, sub_id),
            "p_credits": PRO_MONTHLY_CREDITS,
        },
    ).execute()
    admin().table("profiles").update({"subscription_status": "active"}).eq("stripe_subscription_id", sub_id).execute()


def _apply_subscription(sub: dict, deleted: bool) -> None:
    sub_id = sub["id"]
    if deleted or sub.get("status") in ENDED:
        # Only a subscription currently on a Pro profile: never wipe a free user's credits.
        admin().table("profiles").update({"plan": "free", "credits": 0, "cancel_at_period_end": False}).eq(
            "stripe_subscription_id", sub_id
        ).eq("plan", "pro").execute()
        admin().table("profiles").update({"subscription_status": sub.get("status") or "canceled"}).eq(
            "stripe_subscription_id", sub_id
        ).execute()
        return
    fields = {"subscription_status": sub.get("status"), "cancel_at_period_end": bool(sub.get("cancel_at_period_end"))}
    if _period_end(sub):
        fields["current_period_end"] = _period_end(sub)
    admin().table("profiles").update(fields).eq("stripe_subscription_id", sub_id).execute()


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
    secret = env("STRIPE_WEBHOOK_SECRET")
    if not secret:
        return JSONResponse({"error": "Webhook not configured"}, status_code=503)

    # The signature covers the raw body, so verify before parsing.
    raw = await request.body()
    if not stripe_api.valid_webhook_signature(raw, request.headers.get("stripe-signature") or "", secret):
        return JSONResponse({"error": "Invalid signature"}, status_code=400)
    try:
        event = json.loads(raw)
    except ValueError:
        return JSONResponse({"error": "Invalid JSON"}, status_code=400)

    name, event_id = event.get("type"), event.get("id") or ""
    obj = ((event.get("data") or {}).get("object")) or {}
    if name not in HANDLED or not obj.get("id"):
        return {"ok": True, "ignored": True}

    try:
        if event_id and await run_in_threadpool(_seen, event_id):
            return {"ok": True, "duplicate": True}
        if name == "checkout.session.completed":
            await run_in_threadpool(_apply_checkout, obj)
        elif name == "invoice.paid":
            await run_in_threadpool(_apply_invoice, obj)
        else:
            await run_in_threadpool(_apply_subscription, obj, name == "customer.subscription.deleted")
        if event_id:
            await run_in_threadpool(_record, event_id, name, obj.get("subscription") or obj.get("id"), None)
    except Exception:
        log.exception("Stripe webhook DB update failed")
        return JSONResponse({"error": "DB error"}, status_code=500)  # Stripe will retry
    return {"ok": True}
