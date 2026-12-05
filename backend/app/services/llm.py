import asyncio
import logging
from typing import Literal

import httpx

from app.core.config import Settings
from app.core.errors import ApiError

log = logging.getLogger("app.llm")

OutputType = Literal["summary", "notes", "post"]
Message = dict[str, str]

# Transcripts up to this many characters go to the model in one prompt (~12k tokens).
SINGLE_PASS_CHARS = 48_000
CHUNK_CHARS = 24_000

STYLE = (
    "Use plain text only: no markdown symbols (no #, *, or **). Use short paragraphs and '-' for bullet points. "
    "Write in English unless the transcript is in another language, in which case write in that language. "
    "Use only information from the transcript; never invent facts."
)
PROMPTS: dict[str, str] = {
    "summary": "Write a clear summary of this YouTube video: one short paragraph of overview, then 5-8 bullet "
    "points with the key takeaways. " + STYLE,
    "notes": "Turn this YouTube video into structured study notes: short section headings in CAPS, with concise "
    "bullet points under each. Include important definitions, numbers, steps and examples. " + STYLE,
    "post": "Write a LinkedIn post based on this YouTube video: a strong first line hook, 3-5 short paragraphs or "
    "bullets with the main insights, and a closing question for engagement. Max 220 words. Add 3-4 relevant "
    "hashtags at the end. " + STYLE,
}


async def complete(
    client: httpx.AsyncClient, settings: Settings, messages: list[Message], max_tokens: int = 1500
) -> str:
    if not settings.groq_api_key:
        raise ApiError("UPSTREAM", "The AI service is not configured.", 503)
    payload = {"model": settings.groq_model, "messages": messages, "temperature": 0.3, "max_tokens": max_tokens}
    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}

    last: Exception | None = None
    for attempt in range(2):  # one retry on rate-limit / transient errors
        try:
            r = await client.post(
                "https://api.groq.com/openai/v1/chat/completions", json=payload, headers=headers, timeout=45
            )
            if r.status_code in (429, 500, 502, 503, 504):
                raise httpx.HTTPStatusError("retryable", request=r.request, response=r)
            r.raise_for_status()
            text = (r.json()["choices"][0]["message"]["content"] or "").strip()
            if not text:
                raise ValueError("empty completion")
            return text
        except (httpx.HTTPError, ValueError, KeyError, IndexError) as e:
            last = e
            if attempt == 0:
                await asyncio.sleep(1.5)
    log.error("Groq error: %s", last)
    raise ApiError("UPSTREAM", "The AI service is busy or unavailable. Please try again in a moment.", 502)


def chunk_text(text: str, size: int = CHUNK_CHARS) -> list[str]:
    chunks: list[str] = []
    i = 0
    while i < len(text):
        end = min(i + size, len(text))
        if end < len(text):
            space = text.rfind(" ", i, end)
            if space > i + size * 0.5:
                end = space
        chunks.append(text[i:end].strip())
        i = end
    return [c for c in chunks if c]


async def condense(client: httpx.AsyncClient, settings: Settings, transcript: str) -> str:
    """Long transcript: summarize each chunk (sequentially, to respect rate limits), then merge."""
    if len(transcript) <= SINGLE_PASS_CHARS:
        return transcript
    chunks = chunk_text(transcript)
    partials: list[str] = []
    for n, chunk in enumerate(chunks, 1):
        partials.append(
            await complete(
                client,
                settings,
                [
                    {"role": "system", "content": "Summarize this part of a video transcript into detailed bullet "
                     "points that keep all key facts, numbers, steps and examples. Plain text only."},
                    {"role": "user", "content": f"Part {n} of {len(chunks)}:\n\n{chunk}"},
                ],
                1200,
            )
        )
    return "\n\n".join(f"[Part {n}]\n{p}" for n, p in enumerate(partials, 1))


async def generate_output(
    client: httpx.AsyncClient, settings: Settings, kind: OutputType, title: str, transcript: str
) -> str:
    material = await condense(client, settings, transcript)
    return await complete(
        client,
        settings,
        [
            {"role": "system", "content": PROMPTS[kind]},
            {"role": "user", "content": f"Video title: {title}\n\nTranscript:\n{material}"},
        ],
        700 if kind == "post" else 1500,
    )
