import logging
import os
from typing import Literal

import httpx

from app.core.errors import ApiError

log = logging.getLogger(__name__)

MODEL = "gemini-3.8-flash"  # override with the GEMINI_MODEL env var
FALLBACK_MODEL = "gemini-3.5-flash"  # used when the main model is overloaded
# Gemini's OpenAI-compatible endpoint.
URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
# Transcripts up to this many characters go to the model in one prompt (an hour of speech is ~60k).
SINGLE_PASS_CHARS = 200_000
CHUNK_CHARS = 100_000

OutputType = Literal["summary", "notes", "post", "blog"]


def complete(messages: list[dict], max_tokens: int = 1500) -> str:
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise ApiError("UPSTREAM", "The AI service is not configured.", 503)
    try:
        for model in (os.environ.get("GEMINI_MODEL") or MODEL, FALLBACK_MODEL):
            r = httpx.post(
                URL,
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": model,
                    "messages": messages,
                    # Thinking tokens count against the limit, so leave headroom above the answer length.
                    "reasoning_effort": "low",
                    "max_tokens": max_tokens + 2000,
                },
                timeout=90,
            )
            if r.status_code not in (429, 503):
                break
        r.raise_for_status()
        choices = r.json().get("choices") or []
        text = (choices[0]["message"].get("content") or "").strip() if choices else ""
        if not text:
            raise RuntimeError("empty completion")
        return text
    except Exception:
        log.exception("Gemini error")
        raise ApiError("UPSTREAM", "The AI service is busy or unavailable. Please try again in a moment.", 502)


STYLE = (
    "Use plain text only: no markdown symbols (no #, *, or **). Use short paragraphs and '-' for bullet points. "
    "Write in English unless the transcript is in another language, in which case write in that language. "
    "Use only information from the transcript; never invent facts."
)

PROMPTS: dict[str, str] = {
    "summary": "Write a clear summary of this YouTube video: one short paragraph of overview, "
    "then 5-8 bullet points with the key takeaways. " + STYLE,
    "notes": "Turn this YouTube video into structured study notes: short section headings in CAPS, "
    "with concise bullet points under each. Include important definitions, numbers, steps and examples. " + STYLE,
    "blog": "Write a blog post based on this YouTube video: a clear title on the first line, a short intro, "
    "3-5 sections each with a short heading in CAPS and 1-2 short paragraphs, and a brief conclusion. "
    "Around 450 words. " + STYLE,
    "post": "Write a LinkedIn post based on this YouTube video: a strong first line hook, 3-5 short paragraphs "
    "or bullets with the main insights, and a closing question for engagement. Max 220 words. "
    "Add 3-4 relevant hashtags at the end. " + STYLE,
}


def chunk_text(text: str, size: int = CHUNK_CHARS) -> list[str]:
    chunks: list[str] = []
    i = 0
    while i < len(text):
        end = min(i + size, len(text))
        if end < len(text):
            space = text.rfind(" ", 0, end + 1)
            if space > i + size * 0.5:
                end = space
        chunks.append(text[i:end].strip())
        i = end
    return [c for c in chunks if c]


def _condense(transcript: str) -> str:
    """If the transcript is long: summarize each chunk, then merge the partial notes."""
    if len(transcript) <= SINGLE_PASS_CHARS:
        return transcript
    chunks = chunk_text(transcript)
    partials = [
        complete(
            [
                {
                    "role": "system",
                    "content": "Summarize this part of a video transcript into detailed bullet points that keep "
                    "all key facts, numbers, steps and examples. Plain text only.",
                },
                {"role": "user", "content": f"Part {n + 1} of {len(chunks)}:\n\n{chunk}"},
            ],
            1200,
        )
        for n, chunk in enumerate(chunks)
    ]
    return "\n\n".join(f"[Part {n + 1}]\n{p}" for n, p in enumerate(partials))


def generate_output(kind: OutputType, title: str, transcript: str) -> str:
    material = _condense(transcript)
    return complete(
        [
            {"role": "system", "content": PROMPTS[kind]},
            {"role": "user", "content": f"Video title: {title}\n\nTranscript:\n{material}"},
        ],
        700 if kind == "post" else 1500,
    )
