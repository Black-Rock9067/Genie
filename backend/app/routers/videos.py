"""POST /api/process and POST /api/generate."""

from fastapi import APIRouter

from app.core.config import FREE_DAILY_LIMIT, MAX_VIDEO_SECONDS
from app.core.db import admin, count_today_usage, get_plan, maybe_one, require_processed
from app.core.errors import ApiError
from app.core.security import CurrentUser
from app.schemas import GenerateBody, ProcessBody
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

    # 3. Enforce the free-plan daily limit on the server.
    if get_plan(user.id) == "free" and count_today_usage(user.id) >= FREE_DAILY_LIMIT:
        raise ApiError(
            "LIMIT_REACHED",
            f"You've used your {FREE_DAILY_LIMIT} free videos for today. Upgrade to Pro for unlimited videos.",
            429,
        )

    # 4. Fetch + cache the transcript only if we don't have it.
    if not video:
        t = fetch_transcript(video_id)
        db.table("videos").upsert(
            {
                "video_id": video_id,
                "title": t.title,
                "duration_seconds": t.duration_seconds,
                "transcript": t.transcript,
                "language": t.language,
            },
            on_conflict="video_id",
            ignore_duplicates=True,
        ).execute()
        video = {
            "video_id": video_id,
            "title": t.title,
            "duration_seconds": t.duration_seconds,
            "language": t.language,
        }
        if t.duration_seconds > MAX_VIDEO_SECONDS:
            raise ApiError("TOO_LONG", TOO_LONG, 422)

    # 5. Record usage (unique per user+video, so retries never double count).
    db.table("usage").upsert(
        {"user_id": user.id, "video_id": video_id}, on_conflict="user_id,video_id", ignore_duplicates=True
    ).execute()
    return {"video": video}


@router.post("/generate")
def generate(body: GenerateBody, user: CurrentUser):
    require_processed(user.id, body.videoId)
    db = admin()

    cached = maybe_one(db.table("outputs").select("content").eq("video_id", body.videoId).eq("type", body.type))
    if cached:
        return {"type": body.type, "content": cached["content"], "cached": True}

    video = maybe_one(db.table("videos").select("title,transcript").eq("video_id", body.videoId))
    if not video:
        raise ApiError("NOT_FOUND", "Video not found.", 404)

    content = generate_output(body.type, video["title"], video["transcript"])
    db.table("outputs").upsert(
        {"video_id": body.videoId, "type": body.type, "content": content},
        on_conflict="video_id,type",
        ignore_duplicates=True,
    ).execute()
    return {"type": body.type, "content": content, "cached": False}
