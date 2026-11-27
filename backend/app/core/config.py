import os
from typing import List
from urllib.parse import urlparse
from pydantic_settings import BaseSettings

_INSECURE_JWT_DEFAULTS = {
    "",
    "learnmate_ai_jwt_secret_key_change_in_production_99882233",
    "changeme",
    "secret",
}
_INSECURE_DB_PASSWORDS = {"", "1234", "password", "root"}


class Settings(BaseSettings):
    ENV: str = "development"
    DEBUG: bool = True
    LOG_LEVEL: str = "INFO"

    # MySQL Settings & Engine Pool
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = "1234"
    DB_NAME: str = "learnmate_db"
    DATABASE_URL: str = "mysql+pymysql://root:1234@localhost:3306/learnmate_db"
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    DB_POOL_TIMEOUT: int = 30

    # Security & JWT
    JWT_SECRET: str = "learnmate_ai_jwt_secret_key_change_in_production_99882233"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # CORS
    CORS_ORIGINS: str = (
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"
    )

    # Storage & ZIP Safety Guardrails
    UPLOAD_DIR: str = "uploads"
    EXTRACT_DIR: str = "extracted_projects"
    MAX_ZIP_UPLOAD_MB: int = 25
    MAX_ZIP_ENTRIES: int = 1500
    MAX_EXTRACTED_MB: int = 100
    PROCESSING_TIMEOUT_MINUTES: int = 10

    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    AUTH_RATE_LIMIT_PER_MIN: int = 30
    SUBMIT_RATE_LIMIT_PER_MIN: int = 10

    @property
    def is_production(self) -> bool:
        return self.ENV.strip().lower() in {"prod", "production"}

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    def validate_production_security(self) -> None:
        """Fail fast when ENV=production is misconfigured with insecure development defaults."""
        if not self.is_production:
            return
        if self.JWT_SECRET.strip() in _INSECURE_JWT_DEFAULTS or len(self.JWT_SECRET.strip()) < 32:
            raise RuntimeError(
                "Security error: Production mode requires a strong JWT_SECRET (>= 32 chars) via environment variable."
            )
        if self.effective_password.strip() in _INSECURE_DB_PASSWORDS:
            raise RuntimeError(
                "Security error: Production mode prohibits default/weak database passwords."
            )
        if "*" in self.cors_origins_list or not self.cors_origins_list:
            raise RuntimeError(
                "Security error: Production mode requires explicit CORS_ORIGINS without wildcards."
            )

    @property
    def effective_host(self) -> str:
        try:
            parsed = urlparse(self.DATABASE_URL)
            if parsed.hostname:
                return parsed.hostname
        except Exception:
            pass
        return self.DB_HOST or "localhost"

    @property
    def effective_port(self) -> int:
        try:
            parsed = urlparse(self.DATABASE_URL)
            if parsed.port:
                return parsed.port
        except Exception:
            pass
        return 3306

    @property
    def effective_user(self) -> str:
        try:
            parsed = urlparse(self.DATABASE_URL)
            if parsed.username:
                return parsed.username
        except Exception:
            pass
        return self.DB_USER or "root"

    @property
    def effective_password(self) -> str:
        try:
            parsed = urlparse(self.DATABASE_URL)
            if parsed.password:
                return parsed.password
        except Exception:
            pass
        return self.DB_PASSWORD or ""

    @property
    def effective_db_name(self) -> str:
        try:
            parsed = urlparse(self.DATABASE_URL)
            path = parsed.path.lstrip("/")
            if path:
                return path
        except Exception:
            pass
        return self.DB_NAME or "learnmate_db"

    class Config:
        env_file = (
            os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
                ".env",
            ),
            ".env",
        )
        env_file_encoding = "utf-8"
        extra = "allow"


settings = Settings()
