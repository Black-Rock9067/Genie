from typing import Annotated

import httpx
from fastapi import Depends, Request

from app.core.auth import AuthUser, authenticate
from app.core.config import Settings, get_settings
from app.db.postgrest import Database


def get_http(request: Request) -> httpx.AsyncClient:
    return request.app.state.http


def get_db(request: Request) -> Database:
    return request.app.state.db


async def current_user(
    request: Request,
    http: Annotated[httpx.AsyncClient, Depends(get_http)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthUser:
    return await authenticate(request, http, settings)


SettingsDep = Annotated[Settings, Depends(get_settings)]
HttpDep = Annotated[httpx.AsyncClient, Depends(get_http)]
DbDep = Annotated[Database, Depends(get_db)]
UserDep = Annotated[AuthUser, Depends(current_user)]
