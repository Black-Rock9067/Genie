"""The UI's plan numbers must equal the API's. Fails the build if frontend/lib copies drift."""

import re
from pathlib import Path

import pytest

from app.core import config

FRONTEND_LIB = Path(__file__).resolve().parents[2] / "frontend" / "lib"


def ts_number(file: str, name: str) -> int:
    text = (FRONTEND_LIB / file).read_text()
    match = re.search(rf"export const {name} = (\d+);", text)
    assert match, f"{name} not found in frontend/lib/{file}"
    return int(match.group(1))


@pytest.mark.parametrize(
    "file,name,backend",
    [
        ("site.ts", "PRO_PRICE_INR", config.PRO_PRICE_INR),
        ("site.ts", "PRO_PRICE_USD", config.PRO_PRICE_USD),
        ("limits.ts", "FREE_CREDITS", config.FREE_CREDITS),
        ("limits.ts", "PRO_MONTHLY_CREDITS", config.PRO_MONTHLY_CREDITS),
        ("limits.ts", "CREDIT_MINUTES", config.SECONDS_PER_CREDIT // 60),
        ("limits.ts", "FREE_MAX_MINUTES", config.FREE_MAX_VIDEO_SECONDS // 60),
        ("limits.ts", "MAX_VIDEO_MINUTES", config.MAX_VIDEO_SECONDS // 60),
    ],
)
def test_frontend_matches_backend(file, name, backend):
    assert ts_number(file, name) == backend


def test_free_credits_match_the_database_default():
    sql = (Path(__file__).resolve().parents[1] / "supabase" / "migrations" / "0002_credits.sql").read_text()
    assert f"credits integer not null default {config.FREE_CREDITS}" in sql
