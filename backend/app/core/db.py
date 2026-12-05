import os
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Any

from postgrest.exceptions import APIError as PostgrestError
from supabase import Client, create_client

from app.core.errors import ApiError

_IST = timezone(timedelta(hours=5, minutes=30))


@lru_cache(maxsize=1)
def admin() -> Client:
    """Service-role client. Bypasses RLS: server-only."""
    url = os.environ.get("SUPABASE_URL") or os.environ["NEXT_PUBLIC_SUPABASE_URL"]
    return create_client(url, os.environ["SUPABASE_SERVICE_ROLE_KEY"])


def maybe_one(query: Any) -> dict | None:
    """Runs a filtered select and returns the single row, or None when there is none."""
    try:
        res = query.maybe_single().execute()
    except PostgrestError as e:  # older postgrest-py versions raise 204 for "no rows"
        if str(getattr(e, "code", "")) == "204":
            return None
        raise
    return res.data if res is not None else None


def start_of_today_ist(now: datetime | None = None) -> str:
    """Start of the current day in India (IST, UTC+5:30) as a UTC ISO string."""
    now = now or datetime.now(timezone.utc)
    midnight = now.astimezone(_IST).replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight.astimezone(timezone.utc).isoformat()


def get_plan(user_id: str) -> str:
    row = maybe_one(admin().table("profiles").select("plan").eq("id", user_id))
    return "pro" if row and row.get("plan") == "pro" else "free"


def count_today_usage(user_id: str) -> int:
    res = (
        admin()
        .table("usage")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .gte("created_at", start_of_today_ist())
        .limit(1)
        .execute()
    )
    return res.count or 0


def require_processed(user_id: str, video_id: str) -> None:
    """The user must have processed this video (counts against their plan) to read/generate anything for it."""
    used = maybe_one(admin().table("usage").select("id").eq("user_id", user_id).eq("video_id", video_id))
    if not used:
        raise ApiError("NOT_FOUND", "Process this video first from your dashboard.", 404)
