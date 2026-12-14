"""POST /api/process and POST /api/generate."""

import math

from fastapi import APIRouter

from app.core.config import FREE_MAX_VIDEO_SECONDS, MAX_VIDEO_SECONDS, SECONDS_PER_CREDIT, payments_enabled
from app.core.db import admin, get_profile, maybe_one, require_processed
from app.core.errors import ApiError
from app.core.security import CurrentUser
from app.schemas import GenerateBody, ProcessBody, SaveOutputBody
from app.services.llm import generate_output
from app.services.transcript import fetch_transcript
from app.services.youtube import parse_video_id

router = APIRouter()

TOO_LONG = "This video is longer than 60 minutes. Please try a shorter one."


@router.post("/process")
def process(body: ProcessBody, user: CurrentUser):
    video_id = parse_video_id(body.url)
    if not video_id:
        raise ApiError(
            "INVALID_LINK", "That doesn't look like a YouTube link. Paste a link like youtube.com/watch?v=…", 400
        )
    db = admin()

    # 1. Cache lookup (no paid call yet).
    video = maybe_one(
        db.table("videos").select("video_id,title,duration_seconds,language").eq("video_id", video_id)
    )
    if video and video["duration_seconds"] > MAX_VIDEO_SECONDS:
        raise ApiError("TOO_LONG", TOO_LONG, 422)

    # 2. Already processed by this user? Re-opening is free and doesn't count.
    existing = maybe_one(db.table("usage").select("id").eq("user_id", user.id).eq("video_id", video_id))
    if video and existing:
        return {"video": video}

    # 3. No credits: stop before any paid call.
    plan, credits = get_profile(user.id)
    if credits < 1:
        raise ApiError("INSUFFICIENT_CREDITS", _out_of_credits(plan), 402)

    # 4. Fetch + cache the transcript only if we don't have it. A failure here charges nothing.
    if not video:
        t = fetch_transcript(video_id)
        video = {
            "video_id": video_id,
            "title": t.title,
            "duration_seconds": t.duration_seconds,
            "language": t.language,
        }
        db.table("videos").upsert(
            {**video, "transcript": t.transcript}, on_conflict="video_id", ignore_duplicates=True
        ).execute()

    # 5. Length limits for this plan.
    seconds = video["duration_seconds"]
    if seconds > MAX_VIDEO_SECONDS:
        raise ApiError("TOO_LONG", TOO_LONG, 422)
    if plan == "free" and seconds > FREE_MAX_VIDEO_SECONDS:
        raise ApiError(
            "UPGRADE_REQUIRED",
            f"Free videos can be up to {FREE_MAX_VIDEO_SECONDS // 60} minutes."
            + (" Upgrade to Pro for longer ones." if payments_enabled() else ""),
            402,
        )

    # 6. Charge and record usage in one database transaction (never twice for the same video).
    cost = max(1, math.ceil(seconds / SECONDS_PER_CREDIT))
    spent = db.rpc("spend_credits", {"p_user_id": user.id, "p_video_id": video_id, "p_cost": cost}).execute().data
    if not spent:
        raise ApiError(
            "INSUFFICIENT_CREDITS", f"This video needs {cost} credits and you have {credits}.", 402
        )
    return {"video": video}


def _out_of_credits(plan: str) -> str:
    if plan == "pro":
        return "You've used all your credits for this month. They renew on your next billing date."
    if payments_enabled():
        return "You've used your free videos. Upgrade to Pro to keep going."
    return "You've used your free videos. Paid plans are coming soon."


@router.post("/generate")
def generate(body: GenerateBody, user: CurrentUser):
    require_processed(user.id, body.videoId)
    db = admin()

    cached = maybe_one(db.table("outputs").select("content").eq("video_id", body.videoId).eq("type", body.type))
    if cached and not body.regenerate:
        return {"type": body.type, "content": cached["content"], "cached": True}

    video = maybe_one(db.table("videos").select("title,transcript").eq("video_id", body.videoId))
    if not video:
        raise ApiError("NOT_FOUND", "Video not found.", 404)

    content = generate_output(body.type, video["title"], video["transcript"])
    db.table("outputs").upsert(
        {"video_id": body.videoId, "type": body.type, "content": content},
        on_conflict="video_id,type",
        ignore_duplicates=not body.regenerate,
    ).execute()
    return {"type": body.type, "content": content, "cached": False}


@router.post("/output/save")
def save_output(body: SaveOutputBody, user: CurrentUser):
    """Store the user's edited version of a generated output."""
    require_processed(user.id, body.videoId)
    admin().table("outputs").upsert(
        {"video_id": body.videoId, "type": body.type, "content": body.content.strip()},
        on_conflict="video_id,type",
    ).execute()
    return {"type": body.type, "content": body.content.strip()}
