"""Request bodies."""

from typing import Literal

from pydantic import BaseModel, Field

from app.core.config import VIDEO_ID_PATTERN


class ProcessBody(BaseModel):
    url: str = Field(min_length=1, max_length=500)


class GenerateBody(BaseModel):
    videoId: str = Field(pattern=VIDEO_ID_PATTERN)
    type: Literal["summary", "notes", "post", "blog", "image"]
    regenerate: bool = False


class SaveOutputBody(BaseModel):
    videoId: str = Field(pattern=VIDEO_ID_PATTERN)
    type: Literal["summary", "notes", "post", "blog", "image"]
    content: str = Field(min_length=1, max_length=30000)


class ChatBody(BaseModel):
    videoId: str = Field(pattern=VIDEO_ID_PATTERN)
    message: str = Field(max_length=1000)


class VerifyBody(BaseModel):
    """What Razorpay Checkout hands the browser after a successful subscription payment."""

    razorpay_payment_id: str = Field(pattern=r"^pay_[A-Za-z0-9]{6,40}$")
    razorpay_subscription_id: str = Field(pattern=r"^sub_[A-Za-z0-9]{6,40}$")
    razorpay_signature: str = Field(pattern=r"^[a-f0-9]{64}$")
