from typing import Literal

ErrorCode = Literal[
    "UNAUTHORIZED",
    "BAD_REQUEST",
    "INVALID_LINK",
    "NO_CAPTIONS",
    "TOO_LONG",
    "LIMIT_REACHED",
    "INSUFFICIENT_CREDITS",
    "UPGRADE_REQUIRED",
    "NOT_FOUND",
    "UPSTREAM",
    "SERVER",
]


class ApiError(Exception):
    """An error with a user-facing message. Serialized as {"error": {"code", "message"}}."""

    def __init__(self, code: ErrorCode, message: str, status: int):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
