import os
from dotenv import load_dotenv

load_dotenv()


def _split_csv(value: str) -> list[str]:
    return [v.strip() for v in value.split(",") if v.strip()]


def _bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


APP_NAME = "Thandizo Alert API"
APP_VERSION = "1.1.0"
APP_ENV = os.getenv("THANDIZO_ENV", "development").strip().lower()  # development|staging|production

SECRET_KEY = os.getenv("THANDIZO_SECRET_KEY", "change-me-to-a-long-random-secret")
if APP_ENV == "production" and SECRET_KEY == "change-me-to-a-long-random-secret":
    raise RuntimeError("THANDIZO_SECRET_KEY must be set in production")

DATABASE_URL = os.getenv("THANDIZO_DATABASE_URL", "sqlite:///./thandizo.db")
CORS_ORIGINS = _split_csv(os.getenv("THANDIZO_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"))

# Token/session
TOKEN_TTL_HOURS = int(os.getenv("THANDIZO_TOKEN_TTL_HOURS", "12"))

# Bootstrap admin (created on startup if no admin exists). Set a strong password in real deployments.
BOOTSTRAP_ADMIN_NAME = os.getenv("THANDIZO_BOOTSTRAP_ADMIN_NAME", "System Administrator").strip()
BOOTSTRAP_ADMIN_PHONE = os.getenv("THANDIZO_BOOTSTRAP_ADMIN_PHONE", "").strip()
BOOTSTRAP_ADMIN_PASSWORD = os.getenv("THANDIZO_BOOTSTRAP_ADMIN_PASSWORD", "ChangeMe!123").strip()
BOOTSTRAP_ADMIN_ENABLED = _bool(os.getenv("THANDIZO_BOOTSTRAP_ADMIN_ENABLED", "1"), True)

# Simple in-memory rate limits (demo-friendly; use Redis/WAF in production)
RATE_LIMIT_LOGIN_PER_MIN = int(os.getenv("THANDIZO_RATE_LIMIT_LOGIN_PER_MIN", "10"))
RATE_LIMIT_WRITE_PER_MIN = int(os.getenv("THANDIZO_RATE_LIMIT_WRITE_PER_MIN", "60"))

# Demo mode: allows citizen self-registration without OTP. Keep True for demo, False for production.
ALLOW_CITIZEN_SELF_REGISTER = _bool(os.getenv("THANDIZO_ALLOW_CITIZEN_SELF_REGISTER", "1"), True)
ALLOW_PUBLIC_SIGNUP = _bool(os.getenv("THANDIZO_ALLOW_PUBLIC_SIGNUP", "0"), False)  # never for officials

ALLOWED_DEPARTMENTS = {
    "Police",
    "Security",
    "Hospital",
    "Fire and rescue",
    "Taxi driver",
    "Mechanic",
    "District admin",
    "Administrator",
}

OFFICIAL_DEPARTMENTS = ALLOWED_DEPARTMENTS

DEFAULT_SETTINGS = {
    "Community alerts": "1",
    "USSD service": "1",
    "Photo search": "0",
}
