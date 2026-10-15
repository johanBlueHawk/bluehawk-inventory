import os
import sys
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Lee la configuración del proceso y de los archivos .env: secretos, base de datos, CORS y Vision."""
    PROJECT_NAME: str = "BlueHawk Inventory API"
    VERSION: str = "1.0.0"
    OPENAI_API_KEY: str = Field(default="", repr=False)
    OPENAI_VISION_MODEL: str = "gpt-4.1-mini"
    OPENAI_VISION_TIMEOUT_SECONDS: float = Field(default=30, ge=1, le=60)
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Secret Key for JWT — MANDATORY in production, no insecure fallback
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))  # 8 hours

    # Database URL - SQLite for simple local dev fallback, PostgreSQL in Docker/Prod
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./bluehawk.db")

    # Storage
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "assets"))

    # CORS — whitelisted origins only (no wildcard with credentials)
    BACKEND_CORS_ORIGINS: str = os.getenv(
        "BACKEND_CORS_ORIGINS",
        "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://192.168.10.252",
    )

    model_config = SettingsConfigDict(
        env_file=(Path(__file__).resolve().parents[3] / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True
    )


settings = Settings()

# Validate SECRET_KEY is set (use a safe dev default for local dev only)
if not settings.SECRET_KEY:
    if settings.ENVIRONMENT == "production":
        print("FATAL: SECRET_KEY environment variable is not set. Cannot start in production mode.", file=sys.stderr)
        sys.exit(1)
    else:
        # Safe default for local development ONLY — never used in production
        settings.SECRET_KEY = "bluehawk-LOCAL-DEV-ONLY-key-do-not-use-in-production"

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
