import time
from dataclasses import dataclass

import httpx
from fastapi import Request

from app.core.config import Settings
from app.core.errors import ApiError

_TTL = 30.0
_cache: dict[str, tuple[float, "AuthUser"]] = {}


@dataclass(frozen=True)
class AuthUser:
    id: str
    email: str | None


async def authenticate(request: Request, client: httpx.AsyncClient, settings: Settings) -> AuthUser:
    """Validates the Supabase access token by asking Supabase Auth (works for any key type)."""
    header = request.headers.get("authorization", "")
    token = header[7:].strip() if header.lower().startswith("bearer ") else ""
    if not token:
        raise ApiError("UNAUTHORIZED", "Please sign in to continue.", 401)

    now = time.monotonic()
    hit = _cache.get(token)
    if hit and hit[0] > now:
        return hit[1]

    try:
        r = await client.get(
            f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
            headers={"apikey": settings.supabase_anon_key, "Authorization": f"Bearer {token}"},
        )
    except httpx.HTTPError:
        raise ApiError("UPSTREAM", "Couldn't verify your session. Please try again.", 502)
    if r.status_code != 200:
        raise ApiError("UNAUTHORIZED", "Please sign in to continue.", 401)

    data = r.json()
    user = AuthUser(id=data["id"], email=data.get("email"))
    if len(_cache) > 2000:
        _cache.clear()
    _cache[token] = (now + _TTL, user)
    return user
