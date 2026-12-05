import re
from urllib.parse import parse_qs, urlparse

ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_PATH_RE = re.compile(r"^/(?:shorts|embed|live|v)/([^/?]+)")


def parse_video_id(value: str) -> str | None:
    """Extracts an 11-char YouTube video id from any common link format. Returns None if invalid."""
    raw = value.strip()
    if ID_RE.match(raw):
        return raw
    if not re.match(r"^https?://", raw, re.I):
        raw = "https://" + raw
    try:
        url = urlparse(raw)
    except ValueError:
        return None
    host = re.sub(r"^(www\.|m\.|music\.)", "", (url.hostname or "").lower())

    vid: str | None = None
    if host == "youtu.be":
        parts = url.path.split("/")
        vid = parts[1] if len(parts) > 1 else None
    elif host in ("youtube.com", "youtube-nocookie.com"):
        if url.path == "/watch":
            vid = (parse_qs(url.query).get("v") or [None])[0]
        else:
            m = _PATH_RE.match(url.path)
            vid = m.group(1) if m else None
    return vid if vid and ID_RE.match(vid) else None
