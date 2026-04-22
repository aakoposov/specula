"""Простая JWT-аутентификация c файловым хранилищем users.json."""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

import bcrypt
from jose import JWTError, jwt

from ..config import settings


USERS_FILE = Path(__file__).resolve().parent.parent.parent / "users.json"


def _load_users() -> dict:
    if not USERS_FILE.exists():
        return {}
    try:
        return json.loads(USERS_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def _save_users(users: dict) -> None:
    USERS_FILE.write_text(json.dumps(users, ensure_ascii=False, indent=2), encoding="utf-8")


def _pw_bytes(password: str) -> bytes:
    """bcrypt умеет только до 72 байт. Длинные пароли обрезаем."""
    return password.encode("utf-8")[:72]


def hash_password(password: str) -> str:
    hashed = bcrypt.hashpw(_pw_bytes(password), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(_pw_bytes(plain), hashed.encode("utf-8"))
    except Exception:
        return False


def create_user(email: str, password: str) -> Optional[dict]:
    email = email.strip().lower()
    users = _load_users()
    if email in users:
        return None
    users[email] = {
        "email": email,
        "password_hash": hash_password(password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _save_users(users)
    return users[email]


def authenticate(email: str, password: str) -> Optional[dict]:
    email = email.strip().lower()
    users = _load_users()
    user = users.get(email)
    if not user:
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    return user


def get_user_info(email: str) -> Optional[dict]:
    """Публичная информация о пользователе (без хеша пароля)."""
    email = email.strip().lower()
    users = _load_users()
    u = users.get(email)
    if not u:
        return None
    return {
        "email": u["email"],
        "created_at": u.get("created_at"),
    }


def change_password(email: str, old_password: str, new_password: str) -> bool:
    """Меняет пароль, предварительно проверив старый. True — успех."""
    email = email.strip().lower()
    users = _load_users()
    u = users.get(email)
    if not u:
        return False
    if not verify_password(old_password, u["password_hash"]):
        return False
    u["password_hash"] = hash_password(new_password)
    users[email] = u
    _save_users(users)
    return True


def create_access_token(email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {"sub": email, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        email = payload.get("sub")
        return email if isinstance(email, str) else None
    except JWTError:
        return None
