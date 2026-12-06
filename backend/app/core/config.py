"""Environment loading and app-wide constants."""

import os
from pathlib import Path

try:  # local dev: read backend/.env. In production the platform provides real env vars.
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
except ImportError:
    pass

# Pricing rules. The 2 free credits are the column default in supabase/migrations/0002_credits.sql;
# frontend/lib/limits.ts mirrors these numbers for display.
PRO_MONTHLY_CREDITS = 40
SECONDS_PER_CREDIT = 15 * 60
FREE_MAX_VIDEO_SECONDS = 15 * 60
MAX_VIDEO_SECONDS = 60 * 60
DAILY_CHAT_CAP = 200  # abuse guard, not a plan feature
HISTORY_TURNS = 10
VIDEO_ID_PATTERN = r"^[A-Za-z0-9_-]{11}$"


def env(name: str, default: str | None = None) -> str | None:
    return os.environ.get(name, default)
