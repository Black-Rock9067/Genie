import logging
import os
from functools import lru_cache
from typing import Literal

from groq import Groq

from app.core.errors import ApiError

log = logging.getLogger(__name__)

MODEL = "llama-3.3-70b-versatile"
# Transcripts up to this many characters go to the model in one prompt (~12k tokens).
SINGLE_PASS_CHARS = 48_000
CHUNK_CHARS = 24_000

OutputType = Literal["summary", "notes", "post"]


@lru_cache(maxsize=1)
def _groq() -> Groq:
    return Groq(api_key=os.environ["GROQ_API_KEY"], timeout=45.0)


def complete(messages: list[dict], max_tokens: int = 1500) -> str:
    if not os.environ.get("GROQ_API_KEY"):
        raise ApiError("UPSTREAM", "The AI service is not configured.", 503)
    try:
        r = _groq().chat.completions.create(
            model=MODEL, messages=messages, temperature=0.3, max_tokens=max_tokens
        )
        text = (r.choices[0].message.content or "").strip() if r.choices else ""
        if not text:
            raise RuntimeError("empty completion")
        return text
    except Exception:
        log.exception("Groq error")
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
