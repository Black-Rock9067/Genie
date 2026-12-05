import hashlib
import hmac
import json

from tests.conftest import GROQ_CALLS

ID = "dQw4w9WgXcQ"


def process(client, vid=ID):
    return client.post("/api/process", json={"url": f"https://youtu.be/{vid}"})


def test_requires_auth(anon_client):
    r = anon_client.post("/api/process", json={"url": "x"})
    assert r.status_code == 401 and r.json()["error"]["code"] == "UNAUTHORIZED"


def test_invalid_link(client):
    r = client.post("/api/process", json={"url": "not a link"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "INVALID_LINK"


def test_bad_body(client):
    assert client.post("/api/process", json={}).json()["error"]["code"] == "BAD_REQUEST"


def test_process_caches_and_reopen_is_free(client, db):
    r = process(client)
    assert r.status_code == 200 and r.json()["video"]["title"] == "A Title"
    assert len(db.t["usage"]) == 1 and db.t["videos"][0]["duration_seconds"] == 60
    process(client)
    assert len(db.t["usage"]) == 1


def test_free_limit_enforced_server_side(client):
    for vid in ("aaaaaaaaaa1", "aaaaaaaaaa2", "aaaaaaaaaa3"):
        assert process(client, vid).status_code == 200
    r = process(client, "aaaaaaaaaa4")
    assert r.status_code == 429 and r.json()["error"]["code"] == "LIMIT_REACHED"
    assert process(client, "aaaaaaaaaa1").status_code == 200  # re-open still free


def test_pro_not_limited_by_free_cap(client, db):
    db.t["profiles"][0]["plan"] = "pro"
    for n in range(5):
        assert process(client, f"bbbbbbbbbb{n}").status_code == 200


def test_too_long_rejected(client, db):
    db.t["videos"] = [{"video_id": ID, "title": "t", "duration_seconds": 3601, "transcript": "x"}]
    assert process(client).json()["error"]["code"] == "TOO_LONG"


def test_generate_requires_processing_then_caches(client):
    body = {"videoId": ID, "type": "summary"}
    assert client.post("/api/generate", json=body).status_code == 404
    process(client)
    r1 = client.post("/api/generate", json=body)
    r2 = client.post("/api/generate", json=body)
    assert r1.json() == {"type": "summary", "content": "generated text", "cached": False}
    assert r2.json()["cached"] is True and len(GROQ_CALLS) == 1


def test_chat_grounded_and_saved(client, db):
    process(client)
    r = client.post("/api/chat", json={"videoId": ID, "message": "what is it?"})
    assert r.json() == {"answer": "generated text"}
    assert [c["role"] for c in db.t["chats"]] == ["user", "assistant"]
    system = GROQ_CALLS[-1]["messages"][0]["content"]
    assert "hello world second line" in system and "ONLY the transcript" in system


def sign(body: bytes, secret="whsec"):
    return hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def hook(client, event, name="subscription.activated", sub_id="sub_1", plan="plan_1", sig=None):
    body = json.dumps({"event": name, "payload": {"subscription": {"entity": {
        "id": sub_id, "plan_id": plan, "notes": {"user_id": "u1"}}}}}).encode()
    return client.post("/api/razorpay/webhook", content=body, headers={"x-razorpay-signature": sig or sign(body)})


def test_webhook_rejects_bad_signature(client, db):
    assert hook(client, None, sig="nope").status_code == 400
    assert db.t["profiles"][0]["plan"] == "free"


def test_webhook_upgrade_and_downgrade(client, db):
    assert hook(client, None).json() == {"ok": True}
    assert db.t["profiles"][0] == {"id": "u1", "plan": "pro", "razorpay_subscription_id": "sub_1"}
    hook(client, None, name="subscription.cancelled", sub_id="other")  # stale subscription: no effect
    assert db.t["profiles"][0]["plan"] == "pro"
    hook(client, None, name="subscription.cancelled")
    assert db.t["profiles"][0]["plan"] == "free"


def test_webhook_ignores_other_plan(client, db):
    assert hook(client, None, plan="plan_other").json()["ignored"] is True
    assert db.t["profiles"][0]["plan"] == "free"
