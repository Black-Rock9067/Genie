from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"ok": True}


def test_requires_auth():
    r = client.post("/api/process", json={"url": "x"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNAUTHORIZED"


def test_webhook_rejects_bad_signature(monkeypatch):
    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", "s")
    r = client.post("/api/razorpay/webhook", content=b"{}", headers={"x-razorpay-signature": "bad"})
    assert r.status_code == 400
