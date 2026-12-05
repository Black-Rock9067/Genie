import re
from urllib.parse import parse_qs, urlparse

ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_PATH_RE = re.compile(r"^/(?:shorts|embed|live|v)/([^/?]+)")


def parse_video_id(raw: str) -> str | None:
    """Extracts an 11-char YouTube video id from any common link format, or None."""
    raw = raw.strip()
    if ID_RE.match(raw):
        return raw
    try:
        url = urlparse(raw if re.match(r"^https?://", raw, re.I) else f"https://{raw}")
        host = re.sub(r"^(www\.|m\.|music\.)", "", (url.hostname or ""))
    except ValueError:
        return None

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
