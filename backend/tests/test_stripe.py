"""Stripe checkout / cancel / webhook with Stripe and the database mocked, using Stripe's real signature formula."""

import hashlib
import hmac
import json
import time
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core.security import User, require_user
from app.main import app
from app.routers import stripe_billing as sb
from app.services import stripe as st

client = TestClient(app)
SECRET, PRICE, HOOK = "sk_test_abc", "price_Test1", "whsec_test"
PRICE_ENTITY = {"id": PRICE, "active": True, "currency": "usd", "unit_amount": 500, "recurring": {"interval": "month", "interval_count": 1}}


def sign(raw: bytes, ts: int | None = None, secret: str = HOOK) -> str:
    ts = ts or int(time.time())
    return f"t={ts},v1=" + hmac.new(secret.encode(), f"{ts}.".encode() + raw, hashlib.sha256).hexdigest()


@pytest.fixture(autouse=True)
def setup(monkeypatch):
    app.dependency_overrides[require_user] = lambda: User(id="u1", email="a@b.c")
    for k, v in {"STRIPE_SECRET_KEY": SECRET, "STRIPE_PRICE_ID": PRICE, "STRIPE_WEBHOOK_SECRET": HOOK,
                 "SITE_URL": "https://youtube-bot.example", "PAYMENTS_ENABLED": "true"}.items():
        monkeypatch.setenv(k, v)
    st._price_checked.clear()
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def db(monkeypatch):
    m = MagicMock()
    monkeypatch.setattr(sb, "admin", lambda: m)
    monkeypatch.setattr(sb, "maybe_one", lambda q: None)
    return m


def test_signature_valid_stale_and_wrong_secret():
    raw = b'{"a":1}'
    assert st.valid_webhook_signature(raw, sign(raw), HOOK)
    assert not st.valid_webhook_signature(raw, sign(raw, secret="other"), HOOK)
    assert not st.valid_webhook_signature(raw, sign(raw, ts=int(time.time()) - 3600), HOOK)
    assert not st.valid_webhook_signature(raw + b" ", sign(raw), HOOK)
    assert not st.valid_webhook_signature(raw, "garbage", HOOK)


def test_checkout_creates_session(monkeypatch, db):
    sent = {}
    monkeypatch.setattr(st, "get", lambda k, path: PRICE_ENTITY)
    monkeypatch.setattr(st, "post", lambda k, path, data: sent.update(path=path, data=data) or {"url": "https://checkout.stripe.com/x"})
    r = client.post("/api/stripe/checkout")
    assert r.status_code == 200 and r.json() == {"url": "https://checkout.stripe.com/x"}
    assert sent["path"] == "/checkout/sessions"
    assert sent["data"]["client_reference_id"] == "u1" and sent["data"]["line_items[0][price]"] == PRICE
    assert sent["data"]["subscription_data[metadata][user_id]"] == "u1"


def test_checkout_refuses_wrong_price(monkeypatch, db):
    monkeypatch.setattr(st, "get", lambda k, path: {**PRICE_ENTITY, "unit_amount": 100})
    assert client.post("/api/stripe/checkout").status_code == 503


def test_checkout_blocked_when_payments_off(monkeypatch, db):
    monkeypatch.setenv("PAYMENTS_ENABLED", "false")
    assert client.post("/api/stripe/checkout").status_code == 403


def hook(event: dict, **kw):
    raw = json.dumps(event).encode()
    return client.post("/api/stripe/webhook", content=raw, headers={"stripe-signature": sign(raw)}, **kw)


def test_webhook_rejects_bad_signature(db):
    r = client.post("/api/stripe/webhook", content=b"{}", headers={"stripe-signature": "t=1,v1=bad"})
    assert r.status_code == 400


def paid_invoice(**over):
    inv = {"id": "in_1", "subscription": "sub_1", "customer": "cus_1", "currency": "usd", "amount_paid": 500,
           "subscription_details": {"metadata": {"user_id": "u1"}}}
    return {"id": "evt_1", "type": "invoice.paid", "data": {"object": {**inv, **over}}}


def test_paid_invoice_grants_credits(db):
    assert hook(paid_invoice()).status_code == 200
    name, args = db.rpc.call_args.args
    assert name == "grant_credits_stripe"
    assert args["p_payment_id"] == "in_1" and args["p_user_id"] == "u1" and args["p_credits"] == 40


def test_wrong_amount_grants_nothing(db):
    assert hook(paid_invoice(amount_paid=100)).status_code == 200
    db.rpc.assert_not_called()


def test_duplicate_event_is_ignored(monkeypatch, db):
    monkeypatch.setattr(sb, "maybe_one", lambda q: {"event_id": "evt_1"})
    assert hook(paid_invoice()).json() == {"ok": True, "duplicate": True}
    db.rpc.assert_not_called()


def test_subscription_deleted_downgrades(db):
    ev = {"id": "evt_2", "type": "customer.subscription.deleted", "data": {"object": {"id": "sub_1", "status": "canceled"}}}
    assert hook(ev).status_code == 200
    updates = [c.args[0] for c in db.table.return_value.update.call_args_list]
    assert {"plan": "free", "credits": 0, "cancel_at_period_end": False} in updates


def test_subscription_updated_tracks_cancel_and_period(db):
    ev = {"id": "evt_3", "type": "customer.subscription.updated",
          "data": {"object": {"id": "sub_1", "status": "active", "cancel_at_period_end": True, "current_period_end": 1800000000}}}
    assert hook(ev).status_code == 200
    fields = db.table.return_value.update.call_args.args[0]
    assert fields["cancel_at_period_end"] is True and fields["current_period_end"].startswith("2027-")
