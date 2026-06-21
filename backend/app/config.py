import os
from typing import Optional, List, Any
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator

class Settings(BaseSettings):
    # Load settings from .env file
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    DATABASE_URL: Optional[str] = None
    JWT_SECRET: str = "8f5b4d7c81d89d6e873bcf4402a5c4e951234567890abcdef1234567890abcde"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    UPLOAD_DIR: str = "uploads"
    
    # Comma-separated list of allowed CORS origins, parsed dynamically into a list
    ALLOWED_ORIGINS: List[str] = ["http://localhost", "http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:80"]

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def assemble_db_connection(cls, v: Optional[str]) -> str:
        # Fallback to SQLite if empty or None
        if not v or v.strip() == "":
            return "sqlite:///./contacts.db"
        
        # SQLAlchemy requires postgresql:// instead of postgres://
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql://", 1)
        return v

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_allowed_origins(cls, v: Any) -> List[str]:
        if isinstance(v, list):
            return v
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return ["http://localhost", "http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:80"]

settings = Settings()

# Ensure the upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
