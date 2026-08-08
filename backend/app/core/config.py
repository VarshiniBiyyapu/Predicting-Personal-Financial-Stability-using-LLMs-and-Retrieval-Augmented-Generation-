"""
FinStabilityAI — Application Settings
Uses pydantic-settings for environment variable management.
"""

from pydantic_settings import BaseSettings
from pydantic import Field, validator
from typing import List
import os


class Settings(BaseSettings):
    # ── App ─────────────────────────────────────────────────────
    APP_NAME: str = "FinStabilityAI"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = Field(default="development", env="APP_ENV")
    APP_SECRET_KEY: str = Field(..., env="APP_SECRET_KEY")
    DEBUG: bool = Field(default=True)

    # ── Database ─────────────────────────────────────────────────
    DATABASE_URL: str = Field(..., env="DATABASE_URL")
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "finstability"

    # ── Redis ────────────────────────────────────────────────────
    REDIS_URL: str = Field(default="redis://localhost:6379/0", env="REDIS_URL")

    # ── LLM ─────────────────────────────────────────────────────
    ANTHROPIC_API_KEY: str = Field(..., env="ANTHROPIC_API_KEY")
    CLAUDE_MODEL: str = Field(default="claude-sonnet-4-20250514", env="CLAUDE_MODEL")
    LLM_MAX_TOKENS: int = Field(default=1024)
    LLM_TEMPERATURE: float = Field(default=0.3)

    # ── RAG ──────────────────────────────────────────────────────
    CHROMA_PERSIST_DIR: str = Field(default="./rag/vectorstore/chroma_db")
    EMBEDDING_MODEL: str = Field(default="all-MiniLM-L6-v2")
    RAG_TOP_K: int = Field(default=5)
    RAG_SCORE_THRESHOLD: float = Field(default=0.7)

    # ── ML ───────────────────────────────────────────────────────
    ML_MODEL_PATH: str = Field(default="./ml/models/stability_model.pkl")
    ML_SCALER_PATH: str = Field(default="./ml/models/scaler.pkl")

    # ── JWT ──────────────────────────────────────────────────────
    JWT_SECRET_KEY: str = Field(..., env="JWT_SECRET_KEY")
    JWT_ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7)

    # ── CORS ─────────────────────────────────────────────────────
    ALLOWED_ORIGINS: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:5173"]
    )

    @validator("ALLOWED_ORIGINS", pre=True)
    def parse_origins(cls, v):
        if isinstance(v, str):
            return [o.strip() for o in v.split(",")]
        return v

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings(
    APP_SECRET_KEY=os.getenv("APP_SECRET_KEY", "dev-secret-key-change-in-prod"),
    DATABASE_URL=os.getenv("DATABASE_URL", "postgresql+asyncpg://user:password@localhost/finstability"),
    ANTHROPIC_API_KEY=os.getenv("ANTHROPIC_API_KEY", ""),
    JWT_SECRET_KEY=os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-change-in-prod"),
)
