"""Environment loading and app-wide constants."""

import os
from pathlib import Path

try:  # local dev: read backend/.env. In production the platform provides real env vars.
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
except ImportError:
    pass

# Pricing rules. The 2 free credits are the column default in supabase/migrations/0002_credits.sql;
# frontend/lib/limits.ts and frontend/lib/site.ts mirror these numbers for display, and
# tests/test_pricing_parity.py fails if the two sides drift apart.
FREE_CREDITS = 2
PRO_PRICE_INR = 299
PRO_PRICE_USD = 5  # outside India, billed through Stripe
PRO_MONTHLY_CREDITS = 40
SECONDS_PER_CREDIT = 15 * 60
FREE_MAX_VIDEO_SECONDS = 15 * 60
MAX_VIDEO_SECONDS = 60 * 60
DAILY_CHAT_CAP = 200  # abuse guard, not a plan feature
HISTORY_TURNS = 10
VIDEO_ID_PATTERN = r"^[A-Za-z0-9_-]{11}$"


def env(name: str, default: str | None = None) -> str | None:
    return os.environ.get(name, default)


def payments_enabled() -> bool:
    """Launch switch for paid plans. Must match the frontend's NEXT_PUBLIC_PAYMENTS_ENABLED.

    Off by default, so the API never starts a checkout while the site still says youtube-bot is free,
    even if Razorpay keys are present.
    """
    return (env("PAYMENTS_ENABLED") or "").strip().lower() == "true"
