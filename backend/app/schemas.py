"""Request bodies."""

from typing import Literal

from pydantic import BaseModel, Field

from app.core.config import VIDEO_ID_PATTERN


class ProcessBody(BaseModel):
    url: str = Field(min_length=1, max_length=500)


class GenerateBody(BaseModel):
    videoId: str = Field(pattern=VIDEO_ID_PATTERN)
    type: Literal["summary", "notes", "post"]


class ChatBody(BaseModel):
    videoId: str = Field(pattern=VIDEO_ID_PATTERN)
    message: str = Field(max_length=1000)
