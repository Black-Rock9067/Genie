"""Converts generated pictures to WebP before they are stored."""

import io
import logging

from PIL import Image

log = logging.getLogger("api")


def to_webp(data: bytes, mime: str) -> tuple[bytes, str]:
    """(bytes, mime) as WebP. Returns the input unchanged if it can't be converted or wouldn't get smaller."""
    if mime == "image/webp":
        return data, mime
    try:
        out = io.BytesIO()
        with Image.open(io.BytesIO(data)) as img:
            img.save(out, "WEBP", quality=85, method=4)
    except Exception:
        log.warning("Could not convert image to WebP", exc_info=True)
        return data, mime
    webp = out.getvalue()
    return (webp, "image/webp") if len(webp) < len(data) else (data, mime)
