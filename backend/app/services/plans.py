from datetime import datetime, timedelta, timezone

from app.db.postgrest import Database, eq, gte

IST = timezone(timedelta(hours=5, minutes=30))


def start_of_today_ist(now: datetime | None = None) -> str:
    """Start of the current day in India (IST) as a UTC ISO string."""
    now = (now or datetime.now(timezone.utc)).astimezone(IST)
    return now.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc).isoformat()


async def get_plan(db: Database, user_id: str) -> str:
    row = await db.one("profiles", columns="plan", where={"id": eq(user_id)})
    return "pro" if row and row.get("plan") == "pro" else "free"


async def count_today_usage(db: Database, user_id: str) -> int:
    return await db.count("usage", where={"user_id": eq(user_id), "created_at": gte(start_of_today_ist())})
