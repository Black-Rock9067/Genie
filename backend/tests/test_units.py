from datetime import datetime, timezone

import pytest

from app.services.billing import valid_signature
from app.services.llm import chunk_text
from app.services.plans import start_of_today_ist
from app.services.youtube import parse_video_id

ID = "dQw4w9WgXcQ"


@pytest.mark.parametrize("raw", [
    ID, f"https://www.youtube.com/watch?v={ID}", f"youtube.com/watch?v={ID}&t=5s", f"https://youtu.be/{ID}?si=x",
    f"https://m.youtube.com/shorts/{ID}", f"https://www.youtube.com/embed/{ID}", f"https://www.youtube.com/live/{ID}",
])
def test_parse_valid(raw):
    assert parse_video_id(raw) == ID


@pytest.mark.parametrize("raw", ["", "hello", "https://example.com/watch?v=" + ID, "https://youtube.com/watch?v=short"])
def test_parse_invalid(raw):
    assert parse_video_id(raw) is None


def test_start_of_today_ist():
    # 2026-01-01 20:00 UTC is already Jan 2 01:30 IST -> day starts Jan 1 18:30 UTC
    now = datetime(2026, 1, 1, 20, 0, tzinfo=timezone.utc)
    assert start_of_today_ist(now).startswith("2026-01-01T18:30:00")


def test_chunk_text_covers_everything():
    text = " ".join(["word"] * 5000)
    chunks = chunk_text(text, 1000)
    assert all(len(c) <= 1000 for c in chunks)
    assert " ".join(chunks).split() == text.split()


def test_signature():
    import hashlib, hmac
    sig = hmac.new(b"s", b"body", hashlib.sha256).hexdigest()
    assert valid_signature(b"body", sig, "s")
    assert not valid_signature(b"body", "bad", "s")
    assert not valid_signature(b"body", None, "s")
