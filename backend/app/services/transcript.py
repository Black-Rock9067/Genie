import logging
import math
import os
import re
from dataclasses import dataclass

import httpx

from app.core.errors import ApiError

log = logging.getLogger(__name__)

_NO_CAPTIONS = "This video has no captions, so we can't process it yet."
_SERVICE_DOWN = "Transcripts are temporarily unavailable on our side. Please try again later."


@dataclass
class FetchedTranscript:
    title: str
    transcript: str
    language: str | None
    duration_seconds: int


def _fetch_title(video_id: str) -> str:
    try:
        res = httpx.get(
            "https://www.youtube.com/oembed",
            params={"url": f"https://www.youtube.com/watch?v={video_id}", "format": "json"},
            timeout=8,
        )
        if res.is_success and res.json().get("title"):
            return res.json()["title"]
    except (httpx.HTTPError, ValueError):
        pass
    return f"YouTube video {video_id}"


def fetch_transcript(video_id: str) -> FetchedTranscript:
    """Fetches the transcript via Supadata (paid API). Only native captions: no AI-generated transcripts."""
    key = os.environ.get("TRANSCRIPT_API_KEY")
    if not key:
        log.error("TRANSCRIPT_API_KEY is not set; transcripts cannot be fetched.")
        raise ApiError("UPSTREAM", _SERVICE_DOWN, 503)

    try:
        res = httpx.get(
            "https://api.supadata.ai/v1/youtube/transcript",
            params={"url": f"https://www.youtube.com/watch?v={video_id}", "text": "false", "mode": "native"},
            headers={"x-api-key": key},
            timeout=30,
        )
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "The transcript service is not responding. Please try again in a minute.", 502)

    if res.status_code in (401, 403):
        # Our key is wrong, revoked or out of quota: a config problem, not a user-retryable one.
        log.error(
            "Supadata rejected TRANSCRIPT_API_KEY (HTTP %s): %s. Check the key in the backend env.",
            res.status_code,
            res.text[:200],
        )
        raise ApiError("UPSTREAM", _SERVICE_DOWN, 503)
    if res.status_code == 404:
        raise ApiError("NOT_FOUND", "We couldn't find that video. Is it public?", 404)
    if res.status_code in (202, 206):
        raise ApiError("NO_CAPTIONS", _NO_CAPTIONS, 422)
    if res.status_code == 429:
        raise ApiError("UPSTREAM", "We're busy right now. Please try again shortly.", 503)
    if not res.is_success:
        # Supadata reports missing transcripts as 4xx with an error code in the body.
        try:
            err = str(res.json().get("error") or "")
        except ValueError:
            err = ""
        if re.search(r"transcript-unavailable", err, re.I):
            raise ApiError("NO_CAPTIONS", _NO_CAPTIONS, 422)
        log.warning("Supadata transcript error for %s (HTTP %s): %s", video_id, res.status_code, res.text[:200])
        raise ApiError("UPSTREAM", "Couldn't fetch the transcript. Please try again.", 502)

    data = res.json()
    chunks = data.get("content") if isinstance(data.get("content"), list) else []
    texts = (re.sub(r"\s+", " ", c.get("text", "")).strip() for c in chunks)
    transcript = " ".join(t for t in texts if t)
    if not transcript:
        raise ApiError("NO_CAPTIONS", _NO_CAPTIONS, 422)

    last = chunks[-1]
    duration = math.ceil((last.get("offset", 0) + last.get("duration", 0)) / 1000)
    return FetchedTranscript(
        title=_fetch_title(video_id),
        transcript=transcript,
        language=data.get("lang"),
        duration_seconds=duration,
    )
