"""Authentication: verifies the Supabase access token sent as `Authorization: Bearer <token>`."""

from typing import Annotated

from fastapi import Depends, Header
from pydantic import BaseModel

from app.core.db import admin
from app.core.errors import ApiError


class User(BaseModel):
    id: str
    email: str | None = None


def require_user(authorization: Annotated[str | None, Header()] = None) -> User:
    token = (authorization or "").removeprefix("Bearer ").strip()
    if not token:
        raise ApiError("UNAUTHORIZED", "Please sign in to continue.", 401)
    try:
        res = admin().auth.get_user(token)
    except Exception:
        res = None
    if not res or not res.user:
        raise ApiError("UNAUTHORIZED", "Please sign in to continue.", 401)
    return User(id=res.user.id, email=res.user.email)


CurrentUser = Annotated[User, Depends(require_user)]
