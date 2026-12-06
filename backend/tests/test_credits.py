"""Credit rules for /api/process, the Razorpay webhook/cancel, and the Gemini client."""

import hashlib
import hmac
import json
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core.security import User, require_user
from app.main import app
from app.routers import billing, videos
from app.services import llm
from app.services.transcript import FetchedTranscript

client = TestClient(app)
LINK = "https://youtu.be/dQw4w9WgXcQ"


@pytest.fixture(autouse=True)
def signed_in():
    app.dependency_overrides[require_user] = lambda: User(id="u1", email="a@b.c")
    yield
    app.dependency_overrides.clear()


def setup_process(monkeypatch, *, plan="free", credits=2, seconds=600, processed=False, cached=False, spend=True):
    db = MagicMock()
    db.rpc.return_value.execute.return_value.data = spend
    video = {"video_id": "dQw4w9WgXcQ", "title": "T", "duration_seconds": seconds, "language": "en"}
    rows = iter([video if cached else None, {"id": "x"} if processed else None])
    fetch = MagicMock(return_value=FetchedTranscript("T", "words", "en", seconds))
    monkeypatch.setattr(videos, "admin", lambda: db)
    monkeypatch.setattr(videos, "maybe_one", lambda _q: next(rows))
    monkeypatch.setattr(videos, "get_profile", lambda _u: (plan, credits))
    monkeypatch.setattr(videos, "fetch_transcript", fetch)
    return db, fetch


def process():
    return client.post("/api/process", json={"url": LINK})


@pytest.mark.parametrize("plan,seconds,cost", [("free", 900, 1), ("pro", 901, 2), ("pro", 3600, 4), ("pro", 5, 1)])
def test_charges_by_length(monkeypatch, plan, seconds, cost):
    db, _ = setup_process(monkeypatch, plan=plan, credits=40, seconds=seconds)
    assert process().status_code == 200
    db.rpc.assert_called_once_with("spend_credits", {"p_user_id": "u1", "p_video_id": "dQw4w9WgXcQ", "p_cost": cost})


def test_no_credits_blocks_before_any_paid_call(monkeypatch):
    db, fetch = setup_process(monkeypatch, credits=0)
    r = process()
    assert (r.status_code, r.json()["error"]["code"]) == (402, "INSUFFICIENT_CREDITS")
    fetch.assert_not_called()
    db.rpc.assert_not_called()


def test_reopening_is_free_even_with_no_credits(monkeypatch):
    db, fetch = setup_process(monkeypatch, credits=0, processed=True, cached=True)
    assert process().status_code == 200
    fetch.assert_not_called()
    db.rpc.assert_not_called()


def test_free_user_cannot_process_over_15_minutes(monkeypatch):
    db, _ = setup_process(monkeypatch, seconds=901)
    r = process()
    assert (r.status_code, r.json()["error"]["code"]) == (402, "UPGRADE_REQUIRED")
    db.rpc.assert_not_called()


def test_over_60_minutes_rejected_for_pro(monkeypatch):
    db, _ = setup_process(monkeypatch, plan="pro", credits=40, seconds=3601)
    assert process().json()["error"]["code"] == "TOO_LONG"
    db.rpc.assert_not_called()


def test_not_enough_credits_for_long_video(monkeypatch):
    setup_process(monkeypatch, plan="pro", credits=1, seconds=3600, spend=False)
    r = process()
    assert (r.status_code, r.json()["error"]["code"]) == (402, "INSUFFICIENT_CREDITS")


def webhook(monkeypatch, event, payment_id="pay_1"):
    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", "s")
    monkeypatch.setenv("RAZORPAY_PLAN_ID", "plan_1")
    db = MagicMock()
    monkeypatch.setattr(billing, "admin", lambda: db)
    body = {
        "event": event,
        "payload": {"subscription": {"entity": {"id": "sub_1", "plan_id": "plan_1", "notes": {"user_id": "u1"}}}},
    }
    if payment_id:
        body["payload"]["payment"] = {"entity": {"id": payment_id}}
    raw = json.dumps(body).encode()
    signature = hmac.new(b"s", raw, hashlib.sha256).hexdigest()
    r = client.post("/api/razorpay/webhook", content=raw, headers={"x-razorpay-signature": signature})
    assert r.status_code == 200
    return db


def test_charge_grants_credits_keyed_by_payment(monkeypatch):
    db = webhook(monkeypatch, "subscription.charged")
    db.rpc.assert_called_once_with(
        "grant_credits",
        {"p_payment_id": "pay_1", "p_subscription_id": "sub_1", "p_user_id": "u1", "p_credits": 40},
    )


def test_activated_grants_nothing(monkeypatch):
    db = webhook(monkeypatch, "subscription.activated")
    db.rpc.assert_not_called()
    db.table.assert_not_called()


def test_cancel_event_zeroes_credits_only_for_pro(monkeypatch):
    db = webhook(monkeypatch, "subscription.cancelled", payment_id=None)
    update = db.table.return_value.update
    update.assert_called_once_with({"plan": "free", "credits": 0})
    first = update.return_value.eq
    first.assert_called_once_with("razorpay_subscription_id", "sub_1")
    # A free user whose unpaid checkout expires must keep their free credits.
    first.return_value.eq.assert_called_once_with("plan", "pro")


def test_cancel_endpoint_cancels_at_cycle_end(monkeypatch):
    monkeypatch.setenv("RAZORPAY_KEY_ID", "k")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "s")
    monkeypatch.setattr(billing, "admin", MagicMock())
    monkeypatch.setattr(billing, "maybe_one", lambda _q: {"plan": "pro", "razorpay_subscription_id": "sub_1"})
    post = MagicMock()
    monkeypatch.setattr(billing.httpx, "post", post)
    assert client.post("/api/razorpay/cancel").status_code == 200
    assert post.call_args.args[0] == "https://api.razorpay.com/v1/subscriptions/sub_1/cancel"
    assert post.call_args.kwargs["json"] == {"cancel_at_cycle_end": 1}


def test_cancel_endpoint_rejects_free_user(monkeypatch):
    monkeypatch.setenv("RAZORPAY_KEY_ID", "k")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "s")
    monkeypatch.setattr(billing, "admin", MagicMock())
    monkeypatch.setattr(billing, "maybe_one", lambda _q: {"plan": "free", "razorpay_subscription_id": None})
    assert client.post("/api/razorpay/cancel").status_code == 409


def test_llm_calls_gemini(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "g")
    post = MagicMock()
    post.return_value.json.return_value = {"choices": [{"message": {"content": " hi "}}]}
    monkeypatch.setattr(llm.httpx, "post", post)
    assert llm.complete([{"role": "user", "content": "q"}]) == "hi"
    assert "generativelanguage.googleapis.com" in post.call_args.args[0]
    assert post.call_args.kwargs["headers"] == {"Authorization": "Bearer g"}


def test_llm_falls_back_when_model_is_overloaded(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "g")
    busy = MagicMock(status_code=503)
    ok = MagicMock(status_code=200)
    ok.json.return_value = {"choices": [{"message": {"content": "hi"}}]}
    post = MagicMock(side_effect=[busy, ok])
    monkeypatch.setattr(llm.httpx, "post", post)
    assert llm.complete([{"role": "user", "content": "q"}]) == "hi"
    assert [c.kwargs["json"]["model"] for c in post.call_args_list] == [llm.MODEL, llm.FALLBACK_MODEL]
