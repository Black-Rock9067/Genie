from fastapi import APIRouter

from app.api.deps import DbDep, HttpDep, SettingsDep, UserDep
from app.core.config import FREE_DAILY_LIMIT, MAX_VIDEO_SECONDS, PRO_DAILY_LIMIT
from app.core.errors import ApiError
from app.db.postgrest import eq
from app.schemas import ProcessIn
from app.services.plans import count_today_usage, get_plan
from app.services.transcript import fetch_transcript
from app.services.youtube import parse_video_id

router = APIRouter()
META = "video_id,title,duration_seconds,language"
TOO_LONG = ("TOO_LONG", "This video is longer than 60 minutes. Please try a shorter one.", 422)


@router.post("/process")
async def process(body: ProcessIn, user: UserDep, db: DbDep, http: HttpDep, settings: SettingsDep):
    video_id = parse_video_id(body.url)
    if not video_id:
        raise ApiError("INVALID_LINK", "That doesn't look like a YouTube link. Paste a link like youtube.com/watch?v=…", 400)

    # 1. Cache lookup (no paid call yet).
    cached = await db.one("videos", columns=META, where={"video_id": eq(video_id)})
    if cached and cached["duration_seconds"] > MAX_VIDEO_SECONDS:
        raise ApiError(*TOO_LONG)

    # 2. Already processed by this user? Re-opening is free and doesn't count.
    existing = await db.one("usage", columns="id", where={"user_id": eq(user.id), "video_id": eq(video_id)})
    if cached and existing:
        return {"video": cached}

    # 3. Enforce daily limits on the server.
    plan = await get_plan(db, user.id)
    used_today = await count_today_usage(db, user.id)
    if plan == "free" and used_today >= FREE_DAILY_LIMIT:
        raise ApiError(
            "LIMIT_REACHED",
            f"You've used your {FREE_DAILY_LIMIT} free videos for today. Upgrade to Pro for unlimited videos.",
            429,
        )
    if plan == "pro" and used_today >= PRO_DAILY_LIMIT:
        raise ApiError(
            "LIMIT_REACHED",
            f"You've reached the fair-use limit of {PRO_DAILY_LIMIT} videos per day. Please come back tomorrow.",
            429,
        )

    # 4. Fetch + cache the transcript only if we don't have it.
    video = cached
    if not video:
        t = await fetch_transcript(http, settings, video_id)
        await db.upsert_ignore(
            "videos",
            {
                "video_id": video_id, "title": t.title, "duration_seconds": t.duration_seconds,
                "transcript": t.text, "language": t.language,
            },
            on_conflict="video_id",
        )
        video = {"video_id": video_id, "title": t.title, "duration_seconds": t.duration_seconds, "language": t.language}
        if t.duration_seconds > MAX_VIDEO_SECONDS:
            raise ApiError(*TOO_LONG)

    # 5. Record usage (unique per user+video, so retries never double count).
    await db.upsert_ignore("usage", {"user_id": user.id, "video_id": video_id}, on_conflict="user_id,video_id")
    return {"video": video}
