from fastapi import APIRouter

from app.api.deps import DbDep, HttpDep, SettingsDep, UserDep
from app.core.errors import ApiError
from app.db.postgrest import eq
from app.schemas import GenerateIn
from app.services.llm import generate_output

router = APIRouter()


async def require_processed(db, user_id: str, video_id: str) -> None:
    """The user must have processed this video (counts against their plan) to read/generate anything for it."""
    if not await db.one("usage", columns="id", where={"user_id": eq(user_id), "video_id": eq(video_id)}):
        raise ApiError("NOT_FOUND", "Process this video first from your dashboard.", 404)


@router.post("/generate")
async def generate(body: GenerateIn, user: UserDep, db: DbDep, http: HttpDep, settings: SettingsDep):
    await require_processed(db, user.id, body.videoId)

    where = {"video_id": eq(body.videoId), "type": eq(body.type)}
    cached = await db.one("outputs", columns="content", where=where)
    if cached:
        return {"type": body.type, "content": cached["content"], "cached": True}

    video = await db.one("videos", columns="title,transcript", where={"video_id": eq(body.videoId)})
    if not video:
        raise ApiError("NOT_FOUND", "Video not found.", 404)

    content = await generate_output(http, settings, body.type, video["title"], video["transcript"])
    await db.upsert_ignore(
        "outputs", {"video_id": body.videoId, "type": body.type, "content": content}, on_conflict="video_id,type"
    )
    return {"type": body.type, "content": content, "cached": False}
