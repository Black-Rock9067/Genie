import pytest

from app.services.youtube import parse_video_id


@pytest.mark.parametrize(
    "value",
    [
        "dQw4w9WgXcQ",
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtu.be/dQw4w9WgXcQ?t=5",
        "https://m.youtube.com/shorts/dQw4w9WgXcQ",
    ],
)
def test_valid(value):
    assert parse_video_id(value) == "dQw4w9WgXcQ"


@pytest.mark.parametrize("value", ["", "https://example.com/watch?v=dQw4w9WgXcQ", "not a link"])
def test_invalid(value):
    assert parse_video_id(value) is None
