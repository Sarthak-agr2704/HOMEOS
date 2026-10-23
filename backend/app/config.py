import os
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseModel):
    APP_NAME: str = "HOME//OS"
    APP_ENV: str = os.getenv("APP_ENV", "development")
    IS_DEMO_MODE: bool = os.getenv("IS_DEMO_MODE", "true").lower() in ("true", "1", "yes")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./homeos.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "homeos-super-secret-production-grade-key-2026")
    
    # AI Provider Settings
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "deterministic") # "bedrock" or "deterministic"
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")
    AWS_BEDROCK_MODEL_ID: str = os.getenv("AWS_BEDROCK_MODEL_ID", "anthropic.claude-3-sonnet-20240229-v1:0")
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    
    # Household Default
    DEFAULT_HOUSEHOLD_ID: str = "hh_haven_01"
    DEFAULT_HOUSEHOLD_NAME: str = "Haven Obsidian Residence"
    TIMEZONE: str = os.getenv("TIMEZONE", "America/Los_Angeles")
    
    # CORS
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

settings = Settings()
