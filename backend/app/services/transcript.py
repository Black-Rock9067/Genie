import math
import re
from dataclasses import dataclass

import httpx

from app.core.config import Settings
from app.core.errors import ApiError

NO_CAPTIONS = ("NO_CAPTIONS", "This video has no captions, so we can't process it yet.", 422)


@dataclass(frozen=True)
class Transcript:
    title: str
    text: str
    language: str | None
    duration_seconds: int


async def _fetch_title(client: httpx.AsyncClient, video_id: str) -> str:
    try:
        r = await client.get(
            "https://www.youtube.com/oembed",
            params={"url": f"https://www.youtube.com/watch?v={video_id}", "format": "json"},
            timeout=8,
        )
        if r.status_code == 200 and (title := r.json().get("title")):
            return title
    except (httpx.HTTPError, ValueError):
        pass
    return f"YouTube video {video_id}"


async def fetch_transcript(client: httpx.AsyncClient, settings: Settings, video_id: str) -> Transcript:
    """Fetches native captions via Supadata (paid API). No AI-generated transcripts."""
    if not settings.transcript_api_key:
        raise ApiError("UPSTREAM", "Transcript service is not configured.", 503)

    try:
        r = await client.get(
            "https://api.supadata.ai/v1/youtube/transcript",
            params={"url": f"https://www.youtube.com/watch?v={video_id}", "text": "false", "mode": "native"},
            headers={"x-api-key": settings.transcript_api_key},
            timeout=30,
        )
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "The transcript service is not responding. Please try again in a minute.", 502)

    if r.status_code == 404:
        raise ApiError("NOT_FOUND", "We couldn't find that video. Is it public?", 404)
    if r.status_code in (202, 206):
        raise ApiError(*NO_CAPTIONS)
    if r.status_code == 429:
        raise ApiError("UPSTREAM", "We're busy right now. Please try again shortly.", 503)
    if r.status_code >= 400:
        try:
            err = str(r.json().get("error", ""))
        except ValueError:
            err = ""
        if re.search(r"transcript-unavailable", err, re.I):
            raise ApiError(*NO_CAPTIONS)
        raise ApiError("UPSTREAM", "Couldn't fetch the transcript. Please try again.", 502)

    data = r.json()
    content = data.get("content")
    chunks = content if isinstance(content, list) else []
    text = " ".join(
        t for c in chunks if (t := re.sub(r"\s+", " ", str(c.get("text", ""))).strip())
    )
    if not text:
        raise ApiError(*NO_CAPTIONS)

    last = chunks[-1]
    duration = math.ceil((last.get("offset", 0) + last.get("duration", 0)) / 1000)
    return Transcript(
        title=await _fetch_title(client, video_id), text=text,
        language=data.get("lang"), duration_seconds=duration,
    )
