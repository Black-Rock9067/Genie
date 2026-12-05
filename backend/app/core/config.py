from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

# Business rules live here, in one place.
FREE_DAILY_LIMIT = 3
PRO_DAILY_LIMIT = 50  # fair-use guard for Pro
MAX_VIDEO_SECONDS = 60 * 60
DAILY_CHAT_CAP = 200  # abuse guard, not a plan feature
CHAT_HISTORY_TURNS = 10


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    cors_origins: str = "http://localhost:3000"

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    transcript_api_key: str = ""

    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""
    razorpay_plan_id: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()

