import logging

import httpx
import pytest

from app.core.errors import ApiError
from app.services import transcript


class _Res:
    def __init__(self, status_code, payload=None, text=""):
        self.status_code = status_code
        self._payload = payload
        self.text = text
        self.is_success = 200 <= status_code < 300

    def json(self):
        if self._payload is None:
            raise ValueError("no json")
        return self._payload


def _mock_supadata(monkeypatch, res):
    def fake_get(url, **kwargs):
        if "oembed" in url:
            return _Res(200, {"title": "Test video"})
        return res

    monkeypatch.setattr(transcript.httpx, "get", fake_get)


@pytest.mark.parametrize("status", [401, 403])
def test_rejected_key_logs_config_error(monkeypatch, caplog, status):
    monkeypatch.setenv("TRANSCRIPT_API_KEY", "sd_bad")
    _mock_supadata(monkeypatch, _Res(status, {"error": "unauthorized"}, '{"error":"unauthorized"}'))

    with caplog.at_level(logging.ERROR, logger=transcript.__name__):
        with pytest.raises(ApiError) as exc:
            transcript.fetch_transcript("abc")

    assert exc.value.status == 503
    assert exc.value.message == transcript._SERVICE_DOWN
    assert any("TRANSCRIPT_API_KEY" in r.getMessage() for r in caplog.records)
    assert all("sd_bad" not in r.getMessage() for r in caplog.records)


def test_missing_key_logs_config_error(monkeypatch, caplog):
    monkeypatch.delenv("TRANSCRIPT_API_KEY", raising=False)
    with caplog.at_level(logging.ERROR, logger=transcript.__name__):
        with pytest.raises(ApiError) as exc:
            transcript.fetch_transcript("abc")
    assert exc.value.status == 503
    assert any("not set" in r.getMessage() for r in caplog.records)


def test_success_parses_transcript(monkeypatch):
    monkeypatch.setenv("TRANSCRIPT_API_KEY", "sd_good")
    payload = {
        "lang": "en",
        "content": [
            {"text": "hello  there", "offset": 0, "duration": 1000},
            {"text": "world", "offset": 1000, "duration": 1500},
        ],
    }
    _mock_supadata(monkeypatch, _Res(200, payload))

    t = transcript.fetch_transcript("abc")
    assert t.transcript == "hello there world"
    assert t.language == "en"
    assert t.duration_seconds == 3
    assert t.title == "Test video"


def test_network_error_is_retryable(monkeypatch):
    monkeypatch.setenv("TRANSCRIPT_API_KEY", "sd_good")

    def boom(url, **kwargs):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(transcript.httpx, "get", boom)
    with pytest.raises(ApiError) as exc:
        transcript.fetch_transcript("abc")
    assert exc.value.status == 502
