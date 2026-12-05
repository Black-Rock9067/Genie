from typing import Annotated, Literal

from pydantic import BaseModel, StringConstraints

VideoId = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{11}$")]


class ProcessIn(BaseModel):
    url: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class GenerateIn(BaseModel):
    videoId: VideoId
    type: Literal["summary", "notes", "post"]


class ChatIn(BaseModel):
    videoId: VideoId
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
