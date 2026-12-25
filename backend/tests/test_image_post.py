import base64
import json

import pytest

from app.core.errors import ApiError
from app.services import llm


def test_make_image_brief_parses_json(monkeypatch):
    monkeypatch.setattr(
        llm, "complete", lambda *a, **k: 'Sure!\n{"caption": " Hello #ai ", "image_prompt": "A glowing lamp"}'
    )
    assert llm.make_image_brief("T", "transcript") == ("Hello #ai", "A glowing lamp")


def test_make_image_brief_rejects_garbage(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda *a, **k: "no json here")
    with pytest.raises(ApiError):
        llm.make_image_brief("T", "transcript")


def test_render_image_reads_inline_data(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    png = b"\x89PNG-bytes"

    class R:
        def raise_for_status(self):
            pass

        def json(self):
            return {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": base64.b64encode(png).decode()}}]}}]}

    monkeypatch.setattr(llm.httpx, "post", lambda *a, **k: R())
    assert llm.render_image("a lamp") == (png, "image/png")


def test_render_image_without_image_is_an_api_error(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")

    class R:
        def raise_for_status(self):
            pass

        def json(self):
            return {"candidates": [{"content": {"parts": [{"text": "sorry"}]}}]}

    monkeypatch.setattr(llm.httpx, "post", lambda *a, **k: R())
    with pytest.raises(ApiError):
        llm.render_image("a lamp")


def test_generate_image_post_stores_picture_and_returns_json(monkeypatch):
    from app.routers import videos

    uploaded = {}

    class Bucket:
        def upload(self, path, data, opts):
            uploaded.update(path=path, data=data, opts=opts)

        def get_public_url(self, path):
            return f"https://x.supabase.co/storage/v1/object/public/post-images/{path}"

    class Storage:
        def from_(self, name):
            assert name == "post-images"
            return Bucket()

    class Db:
        storage = Storage()

    monkeypatch.setattr(videos, "admin", lambda: Db())
    monkeypatch.setattr(videos, "make_image_brief", lambda t, tr: ("cap #x", "prompt"))
    monkeypatch.setattr(videos, "render_image", lambda p: (b"img", "image/png"))

    out = json.loads(videos._generate_image_post("abcdefghijk", "T", "tr"))
    assert out["caption"] == "cap #x"
    assert out["image_url"].endswith(".png") and "abcdefghijk/" in out["image_url"]
    assert uploaded["data"] == b"img" and uploaded["opts"] == {"content-type": "image/png"}


def test_to_webp_shrinks_a_png():
    import io
    import os

    from PIL import Image

    from app.services.images import to_webp

    buf = io.BytesIO()
    Image.frombytes("RGB", (64, 64), os.urandom(64 * 64 * 3)).resize((256, 256)).save(buf, "PNG")
    data, mime = to_webp(buf.getvalue(), "image/png")
    assert mime == "image/webp" and data[8:12] == b"WEBP" and len(data) < len(buf.getvalue())


def test_to_webp_keeps_what_it_cannot_read():
    from app.services.images import to_webp

    assert to_webp(b"not an image", "image/png") == (b"not an image", "image/png")
