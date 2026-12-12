"""Razorpay subscribe / verify / cancel / webhook, with Razorpay and the database mocked.

Uses Razorpay's test-mode key shape (rzp_test_...) and its real signature formulas, so these
are the same checks a test-mode checkout goes through, without calling Razorpay.
"""

import hashlib
import hmac
import json
from unittest.mock import MagicMock

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.security import User, require_user
from app.main import app
from app.routers import billing
from app.services import razorpay as rzp

client = TestClient(app)
KEY_ID, KEY_SECRET, PLAN, HOOK_SECRET = "rzp_test_abc123", "test_secret", "plan_Test123", "hook_secret"
PLAN_ENTITY = {"id": PLAN, "period": "monthly", "interval": 1, "item": {"amount": 29900, "currency": "INR"}}
SUB = {"id": "sub_Test123", "plan_id": PLAN, "status": "active", "current_end": 1800000000, "notes": {"user_id": "u1"}}
PAYMENT = {"id": "pay_Test123", "status": "captured", "amount": 29900, "currency": "INR"}


@pytest.fixture(autouse=True)
def setup(monkeypatch):
    app.dependency_overrides[require_user] = lambda: User(id="u1", email="a@b.c")
    for name, value in {
        "RAZORPAY_KEY_ID": KEY_ID,
        "RAZORPAY_KEY_SECRET": KEY_SECRET,
        "RAZORPAY_PLAN_ID": PLAN,
        "RAZORPAY_WEBHOOK_SECRET": HOOK_SECRET,
        "PAYMENTS_ENABLED": "true",
    }.items():
        monkeypatch.setenv(name, value)
    rzp._plan_checked.clear()
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def db(monkeypatch):
    mock = MagicMock()
    monkeypatch.setattr(billing, "admin", lambda: mock)
    return mock


def profile(monkeypatch, **row):
    base = {"plan": "free", "credits": 2, "razorpay_subscription_id": None, "cancel_at_period_end": False}
    monkeypatch.setattr(billing, "maybe_one", lambda _q: {**base, **row})


def razorpay(monkeypatch, gets=None, post_result=None):
    """Fake Razorpay API: `gets` maps a path to its JSON (or an exception)."""
    gets = {f"/plans/{PLAN}": PLAN_ENTITY, **(gets or {})}

    def fake_get(_k, path):
        result = gets[path]
        if isinstance(result, Exception):
            raise result
        return result

    post = MagicMock(return_value=post_result or {"id": "sub_New123"})
    monkeypatch.setattr(rzp, "get", fake_get)
    monkeypatch.setattr(rzp, "post", post)
    return post


def checkout_signature(payment_id, subscription_id, secret=KEY_SECRET):
    return hmac.new(secret.encode(), f"{payment_id}|{subscription_id}".encode(), hashlib.sha256).hexdigest()


def verify_body(**over):
    body = {
        "razorpay_payment_id": PAYMENT["id"],
        "razorpay_subscription_id": SUB["id"],
        "razorpay_signature": checkout_signature(PAYMENT["id"], SUB["id"]),
    }
    return {**body, **over}


# --- subscribe ---------------------------------------------------------------------------------


def test_subscribe_is_closed_while_payments_are_off(monkeypatch, db):
    monkeypatch.setenv("PAYMENTS_ENABLED", "")
    post = razorpay(monkeypatch)
    r = client.post("/api/razorpay/subscribe")
    assert r.status_code == 403
    post.assert_not_called()


def test_subscribe_refuses_a_plan_that_does_not_match_the_site_price(monkeypatch, db):
    profile(monkeypatch)
    wrong = {**PLAN_ENTITY, "item": {"amount": 49900, "currency": "INR"}}
    post = razorpay(monkeypatch, gets={f"/plans/{PLAN}": wrong})
    r = client.post("/api/razorpay/subscribe")
    assert r.status_code == 503
    post.assert_not_called()


def test_subscribe_creates_a_subscription_tagged_with_the_user(monkeypatch, db):
    profile(monkeypatch)
    post = razorpay(monkeypatch)
    r = client.post("/api/razorpay/subscribe")
    assert r.status_code == 200
    assert r.json() == {"subscriptionId": "sub_New123", "keyId": KEY_ID, "email": "a@b.c"}
    path, payload = post.call_args.args[1], post.call_args.args[2]
    assert path == "/subscriptions"
    assert payload["plan_id"] == PLAN and payload["notes"] == {"user_id": "u1"}
    db.table.return_value.update.assert_called_once_with(
        {"razorpay_subscription_id": "sub_New123", "subscription_status": "created", "cancel_at_period_end": False}
    )


def test_subscribe_reuses_the_users_unpaid_checkout(monkeypatch, db):
    profile(monkeypatch, razorpay_subscription_id="sub_Open123")
    open_sub = {**SUB, "id": "sub_Open123", "status": "created"}
    post = razorpay(monkeypatch, gets={"/subscriptions/sub_Open123": open_sub})
    r = client.post("/api/razorpay/subscribe")
    assert r.json()["subscriptionId"] == "sub_Open123"
    post.assert_not_called()


def test_subscribe_rejects_pro_users(monkeypatch, db):
    profile(monkeypatch, plan="pro")
    post = razorpay(monkeypatch)
    assert client.post("/api/razorpay/subscribe").status_code == 409
    post.assert_not_called()


# --- verify ------------------------------------------------------------------------------------


def test_verify_grants_pro_for_a_captured_payment(monkeypatch, db):
    profile(monkeypatch, razorpay_subscription_id=SUB["id"])
    razorpay(monkeypatch, gets={f"/subscriptions/{SUB['id']}": SUB, f"/payments/{PAYMENT['id']}": PAYMENT})
    r = client.post("/api/razorpay/verify", json=verify_body())
    assert r.status_code == 200 and r.json()["status"] == "active"
    db.rpc.assert_called_once_with(
        "grant_credits",
        {"p_payment_id": PAYMENT["id"], "p_subscription_id": SUB["id"], "p_user_id": "u1", "p_credits": 40},
    )


def test_verify_rejects_a_forged_signature(monkeypatch, db):
    profile(monkeypatch, razorpay_subscription_id=SUB["id"])
    razorpay(monkeypatch)
    forged = checkout_signature(PAYMENT["id"], SUB["id"], secret="not_our_secret")
    r = client.post("/api/razorpay/verify", json=verify_body(razorpay_signature=forged))
    assert r.status_code == 400
    db.rpc.assert_not_called()


def test_verify_rejects_someone_elses_subscription(monkeypatch, db):
    profile(monkeypatch, razorpay_subscription_id="sub_Mine123")
    razorpay(monkeypatch)
    assert client.post("/api/razorpay/verify", json=verify_body()).status_code == 400
    db.rpc.assert_not_called()


@pytest.mark.parametrize("payment", [{**PAYMENT, "status": "authorized"}, {**PAYMENT, "amount": 100}])
def test_verify_leaves_unsettled_or_short_payments_to_the_webhook(monkeypatch, db, payment):
    profile(monkeypatch, razorpay_subscription_id=SUB["id"])
    razorpay(monkeypatch, gets={f"/subscriptions/{SUB['id']}": SUB, f"/payments/{PAYMENT['id']}": payment})
    r = client.post("/api/razorpay/verify", json=verify_body())
    assert (r.status_code, r.json()) == (202, {"status": "processing"})
    db.rpc.assert_not_called()


def test_verify_reports_razorpay_outage_without_granting(monkeypatch, db):
    profile(monkeypatch, razorpay_subscription_id=SUB["id"])
    razorpay(monkeypatch, gets={f"/subscriptions/{SUB['id']}": httpx.ConnectError("down")})
    assert client.post("/api/razorpay/verify", json=verify_body()).status_code == 502
    db.rpc.assert_not_called()


def test_verify_rejects_malformed_ids(db):
    assert client.post("/api/razorpay/verify", json=verify_body(razorpay_payment_id="x")).status_code == 400


# --- cancel ------------------------------------------------------------------------------------


def test_cancel_schedules_cancellation_at_period_end(monkeypatch, db):
    profile(monkeypatch, plan="pro", razorpay_subscription_id=SUB["id"])
    post = razorpay(monkeypatch, post_result={**SUB, "current_end": 1800000000})
    r = client.post("/api/razorpay/cancel")
    assert r.status_code == 200 and r.json()["endsAt"].startswith("2027-01-15")
    assert post.call_args.args[1:] == (f"/subscriptions/{SUB['id']}/cancel", {"cancel_at_cycle_end": 1})
    assert db.table.return_value.update.call_args.args[0]["cancel_at_period_end"] is True


def test_cancel_twice_does_not_call_razorpay_again(monkeypatch, db):
    profile(monkeypatch, plan="pro", razorpay_subscription_id=SUB["id"], cancel_at_period_end=True)
    post = razorpay(monkeypatch)
    assert client.post("/api/razorpay/cancel").status_code == 200
    post.assert_not_called()


def test_cancel_works_even_after_payments_are_switched_off(monkeypatch, db):
    monkeypatch.setenv("PAYMENTS_ENABLED", "")
    profile(monkeypatch, plan="pro", razorpay_subscription_id=SUB["id"])
    razorpay(monkeypatch, post_result=SUB)
    assert client.post("/api/razorpay/cancel").status_code == 200


def test_cancel_rejects_free_users(monkeypatch, db):
    profile(monkeypatch)
    razorpay(monkeypatch)
    assert client.post("/api/razorpay/cancel").status_code == 409


# --- webhook -----------------------------------------------------------------------------------


def send_webhook(event, *, payment=PAYMENT, sub=SUB, event_id="evt_1", secret=HOOK_SECRET):
    body = {"event": event, "payload": {"subscription": {"entity": sub}}}
    if payment:
        body["payload"]["payment"] = {"entity": payment}
    raw = json.dumps(body).encode()
    signature = hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    headers = {"x-razorpay-signature": signature, "x-razorpay-event-id": event_id}
    return client.post("/api/razorpay/webhook", content=raw, headers=headers)


@pytest.fixture
def fresh_events(monkeypatch):
    monkeypatch.setattr(billing, "maybe_one", lambda _q: None)  # no event seen before


def test_webhook_charge_grants_credits_and_records_the_event(db, fresh_events):
    assert send_webhook("subscription.charged").status_code == 200
    db.rpc.assert_called_once_with(
        "grant_credits",
        {"p_payment_id": PAYMENT["id"], "p_subscription_id": SUB["id"], "p_user_id": "u1", "p_credits": 40},
    )
    db.table.assert_any_call("payment_events")


def test_webhook_ignores_a_charge_that_is_not_the_pro_price(db, fresh_events):
    assert send_webhook("subscription.charged", payment={**PAYMENT, "amount": 100}).status_code == 200
    db.rpc.assert_not_called()


def test_webhook_applies_each_event_once(monkeypatch, db):
    monkeypatch.setattr(billing, "maybe_one", lambda _q: {"event_id": "evt_1"})
    r = send_webhook("subscription.charged")
    assert r.json() == {"ok": True, "duplicate": True}
    db.rpc.assert_not_called()


def test_webhook_activated_only_updates_status(db, fresh_events):
    assert send_webhook("subscription.activated", payment=None).status_code == 200
    db.rpc.assert_not_called()
    db.table.return_value.update.assert_called_once_with({"subscription_status": "active"})


def test_webhook_cancel_downgrades_only_pro(db, fresh_events):
    assert send_webhook("subscription.cancelled", payment=None, sub={**SUB, "status": "cancelled"}).status_code == 200
    update = db.table.return_value.update
    update.assert_any_call({"plan": "free", "credits": 0, "cancel_at_period_end": False})
    first = update.return_value.eq
    first.assert_any_call("razorpay_subscription_id", SUB["id"])
    # A free user whose unpaid checkout expires must keep their free credits.
    first.return_value.eq.assert_called_once_with("plan", "pro")


def test_webhook_rejects_a_bad_signature(db):
    assert send_webhook("subscription.charged", secret="wrong").status_code == 400
    db.rpc.assert_not_called()


def test_webhook_ignores_other_plans(db, fresh_events):
    r = send_webhook("subscription.charged", sub={**SUB, "plan_id": "plan_Other"})
    assert r.json() == {"ok": True, "ignored": True}
    db.rpc.assert_not_called()


def test_webhook_db_failure_asks_razorpay_to_retry(monkeypatch, db, fresh_events):
    db.rpc.side_effect = RuntimeError("db down")
    assert send_webhook("subscription.charged").status_code == 500


# --- signatures and plan check -----------------------------------------------------------------


def test_checkout_signature_matches_razorpays_formula():
    sig = checkout_signature("pay_A", "sub_B")
    assert rzp.valid_checkout_signature("pay_A", "sub_B", sig, KEY_SECRET)
    assert not rzp.valid_checkout_signature("pay_A", "sub_C", sig, KEY_SECRET)


def test_plan_check_is_cached(monkeypatch):
    calls = []
    monkeypatch.setattr(rzp, "get", lambda _k, path: calls.append(path) or PLAN_ENTITY)
    k = rzp.keys()
    rzp.check_plan(k)
    rzp.check_plan(k)
    assert calls == [f"/plans/{PLAN}"] and k.test_mode


def test_reads_retry_once_but_writes_never_do(monkeypatch):
    monkeypatch.setattr(rzp.time, "sleep", lambda _s: None)
    busy = httpx.Response(503, request=httpx.Request("GET", "https://api.razorpay.com/v1/x"))
    ok = httpx.Response(200, json={"id": "x"}, request=httpx.Request("GET", "https://api.razorpay.com/v1/x"))
    calls = MagicMock(side_effect=[busy, ok])
    monkeypatch.setattr(rzp.httpx, "request", calls)
    k = rzp.keys()
    assert rzp.get(k, "/x") == {"id": "x"} and calls.call_count == 2

    calls = MagicMock(return_value=httpx.Response(503, request=httpx.Request("POST", "https://api.razorpay.com/v1/x")))
    monkeypatch.setattr(rzp.httpx, "request", calls)
    with pytest.raises(httpx.HTTPStatusError):
        rzp.post(k, "/x", {})
    assert calls.call_count == 1
