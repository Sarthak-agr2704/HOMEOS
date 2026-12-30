import os
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()


def _parse_origins(raw: str) -> list[str]:
    defaults = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "https://homeos-mauve.vercel.app",
    ]
    if not raw.strip():
        return defaults
    parsed = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    return parsed or defaults


class Settings(BaseModel):
    APP_NAME: str = "HOME//OS"
    APP_ENV: str = os.getenv("APP_ENV", "development")
    IS_DEMO_MODE: bool = os.getenv("IS_DEMO_MODE", "true").lower() in ("true", "1", "yes")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./homeos.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "homeos-dev-only-change-in-production")

    # Authentication & Household Isolation (opt-in enforcement so demo mode works out-of-the-box)
    AUTH_ENABLED: bool = os.getenv("AUTH_ENABLED", "false").lower() in ("true", "1", "yes")
    MCP_API_KEY: str = os.getenv("MCP_API_KEY", "")

    # AI Provider Settings ("deterministic", "bedrock", or "openai")
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "deterministic").lower()
    AI_REQUEST_TIMEOUT_SECONDS: float = float(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "25"))
    AI_MAX_STEPS: int = int(os.getenv("AI_MAX_STEPS", "4"))

    # Amazon Bedrock configuration (optional)
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")
    AWS_BEDROCK_MODEL_ID: str = os.getenv("AWS_BEDROCK_MODEL_ID", "anthropic.claude-3-sonnet-20240229-v1:0")
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")

    # OpenAI-compatible provider configuration (optional)
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    # Semantic Embedding Provider ("local", "openai", or "bedrock")
    EMBEDDING_PROVIDER: str = os.getenv("EMBEDDING_PROVIDER", "local").lower()

    # Optional IoT Integrations
    HA_BASE_URL: str = os.getenv("HA_BASE_URL", "")
    HA_ACCESS_TOKEN: str = os.getenv("HA_ACCESS_TOKEN", "")
    MQTT_BROKER_HOST: str = os.getenv("MQTT_BROKER_HOST", "")
    MQTT_BROKER_PORT: int = int(os.getenv("MQTT_BROKER_PORT", "1883"))
    MQTT_USERNAME: str = os.getenv("MQTT_USERNAME", "")
    MQTT_PASSWORD: str = os.getenv("MQTT_PASSWORD", "")
    MQTT_USE_TLS: bool = os.getenv("MQTT_USE_TLS", "true").lower() in ("true", "1", "yes")

    # Household Default (used only in demo mode or when AUTH_ENABLED=false)
    DEFAULT_HOUSEHOLD_ID: str = os.getenv("DEFAULT_HOUSEHOLD_ID", "hh_haven_01")
    DEFAULT_HOUSEHOLD_NAME: str = os.getenv("DEFAULT_HOUSEHOLD_NAME", "Haven Obsidian Residence")
    TIMEZONE: str = os.getenv("TIMEZONE", "America/Los_Angeles")

    # CORS (explicit allowlist; wildcard disabled by default in production)
    CORS_ORIGINS: list[str] = _parse_origins(os.getenv("CORS_ORIGINS", ""))
    ALLOW_CORS_WILDCARD: bool = os.getenv("ALLOW_CORS_WILDCARD", "false").lower() in ("true", "1", "yes")


settings = Settings()
