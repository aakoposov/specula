"""
Юнит-тесты на сервис аутентификации (app/services/auth_service.py).

Используем monkeypatch + tmp_path, чтобы перехватить USERS_FILE и не трогать
боевой users.json. Проверяем:
  * hash_password выдаёт разные хеши для одного пароля (bcrypt salt);
  * verify_password принимает верный и отклоняет неверный;
  * create_user сохраняет в файл и отклоняет дубликат email;
  * authenticate работает на созданном пользователе;
  * change_password меняет хеш, разрешая логин только новым паролем;
  * bcrypt-пароль >72 байт корректно усекается и не валит хеширование;
  * decode_token восстанавливает email из токена, создаваемого create_access_token.
"""
from __future__ import annotations

from pathlib import Path

import pytest

from app.services import auth_service


@pytest.fixture
def users_file(tmp_path: Path, monkeypatch) -> Path:
    """Изолированный users.json, в который свободно можно писать в тесте."""
    fake = tmp_path / "users.json"
    monkeypatch.setattr(auth_service, "USERS_FILE", fake)
    return fake


class TestPasswordHashing:
    def test_hash_is_different_each_call(self):
        h1 = auth_service.hash_password("secret123")
        h2 = auth_service.hash_password("secret123")
        # Salt гарантирует разные хеши для одного пароля
        assert h1 != h2

    def test_verify_correct_password(self):
        h = auth_service.hash_password("secret123")
        assert auth_service.verify_password("secret123", h) is True

    def test_verify_wrong_password(self):
        h = auth_service.hash_password("secret123")
        assert auth_service.verify_password("wrong", h) is False

    def test_long_password_truncated_not_crashing(self):
        # bcrypt не умеет >72 байт — сервис обрезает; не должно упасть
        long_pw = "x" * 200
        h = auth_service.hash_password(long_pw)
        # Первые 72 байта совпадают → verify проходит
        assert auth_service.verify_password(long_pw, h) is True


class TestUserLifecycle:
    def test_create_and_authenticate(self, users_file: Path):
        user = auth_service.create_user("test@example.com", "password123")
        assert user is not None
        assert user["email"] == "test@example.com"
        # Файл создался
        assert users_file.exists()

        auth = auth_service.authenticate("test@example.com", "password123")
        assert auth is not None
        assert auth["email"] == "test@example.com"

    def test_create_user_normalises_email(self, users_file: Path):
        auth_service.create_user("  Test@Example.COM  ", "password123")
        # authenticate в любом регистре должен сработать
        assert auth_service.authenticate("test@example.com", "password123") is not None
        assert auth_service.authenticate("TEST@EXAMPLE.COM", "password123") is not None

    def test_duplicate_email_rejected(self, users_file: Path):
        assert auth_service.create_user("dup@example.com", "password123") is not None
        # Повторная регистрация → None
        assert auth_service.create_user("dup@example.com", "other123") is None

    def test_authenticate_wrong_password(self, users_file: Path):
        auth_service.create_user("user@example.com", "password123")
        assert auth_service.authenticate("user@example.com", "wrong") is None

    def test_authenticate_unknown_email(self, users_file: Path):
        assert auth_service.authenticate("nobody@example.com", "any") is None

    def test_change_password(self, users_file: Path):
        auth_service.create_user("user@example.com", "oldpass123")
        ok = auth_service.change_password("user@example.com", "oldpass123", "newpass456")
        assert ok is True
        # Старый пароль больше не подходит, новый — да
        assert auth_service.authenticate("user@example.com", "oldpass123") is None
        assert auth_service.authenticate("user@example.com", "newpass456") is not None

    def test_change_password_wrong_old_fails(self, users_file: Path):
        auth_service.create_user("user@example.com", "oldpass123")
        ok = auth_service.change_password("user@example.com", "badold", "newpass456")
        assert ok is False

    def test_get_user_info_hides_password_hash(self, users_file: Path):
        auth_service.create_user("user@example.com", "password123")
        info = auth_service.get_user_info("user@example.com")
        assert info is not None
        assert "password_hash" not in info
        assert info["email"] == "user@example.com"


class TestJWT:
    def test_token_roundtrip(self):
        token = auth_service.create_access_token("user@example.com")
        assert isinstance(token, str) and len(token) > 10
        decoded = auth_service.decode_token(token)
        assert decoded == "user@example.com"

    def test_invalid_token_returns_none(self):
        assert auth_service.decode_token("not.a.jwt") is None
        assert auth_service.decode_token("") is None
