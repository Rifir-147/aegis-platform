"""
Aegis Platform — Configuration
Loads settings from .env file with sensible defaults for local development.
"""

from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional
import os
from pathlib import Path

# Ensure .env is loaded from backend directory
_env_file = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Database
    database_url: str = Field(
        default="sqlite+aiosqlite:///./aegis.db",
        description="Async SQLAlchemy database URL",
    )

    # Redis
    redis_url: str = Field(
        default="redis://localhost:6379/0",
        description="Redis connection URL",
    )

    # API Server
    api_host: str = Field(default="0.0.0.0")
    api_port: int = Field(default=8000)

    # LLM Configuration
    llm_provider: str = Field(
        default="gemini",
        description="LLM provider: 'gemini' or 'mock'",
    )
    gemini_api_key: Optional[str] = Field(
        default=None,
        description="Google Gemini API key",
    )
    gemini_model: str = Field(
        default="gemini-2.0-flash",
        description="Gemini model identifier",
    )

    # CORS
    frontend_url: str = Field(
        default="http://localhost:5173",
        description="Frontend origin for CORS",
    )

    model_config = {
        "env_file": str(_env_file),
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
    }


# Singleton settings instance
settings = Settings()
