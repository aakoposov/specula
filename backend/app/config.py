"""Настройки приложения."""
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Diplom API"
    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 дней

    frontend_origin: str = "http://localhost:5173"

    # Парсеры
    max_products: int = 40
    page_timeout: int = 30  # сек
    headless: bool = True


    email_mode: Literal["console", "smtp"] = "console"
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True
    smtp_from: str = "Specula <noreply@specula.local>"

    monitor_enabled: bool = False
    monitor_interval_seconds: int = 60 * 30


settings = Settings()
