"""
Юнит-тесты сервиса e-mail-уведомлений
"""
from __future__ import annotations

import pytest

from app.services import email_service


class TestConsoleMode:
    def test_send_email_prints_and_succeeds(self, capsys, monkeypatch):
        monkeypatch.setattr(email_service.settings, "email_mode", "console")
        res = email_service.send_email(
            to="user@example.com",
            subject="Hello",
            body="Body text",
        )
        assert res.ok is True
        assert res.mode == "console"
        out = capsys.readouterr().out
        assert "[EMAIL/console]" in out
        assert "user@example.com" in out
        assert "Hello" in out
        assert "Body text" in out

    def test_invalid_recipient_rejected(self, monkeypatch):
        monkeypatch.setattr(email_service.settings, "email_mode", "console")
        for bad in ["", "no-at-sign", None]:
            res = email_service.send_email(to=bad or "", subject="s", body="b")
            assert res.ok is False

    def test_console_mode_does_not_need_smtp_config(self, monkeypatch):
        monkeypatch.setattr(email_service.settings, "email_mode", "console")
        monkeypatch.setattr(email_service.settings, "smtp_host", "")
        monkeypatch.setattr(email_service.settings, "smtp_user", "")
        res = email_service.send_email("u@e.com", "s", "b")
        assert res.ok is True

class TestFormatAlertEmail:
    def test_subject_contains_title(self):
        subj, body = email_service.format_alert_email(
            title="Цены упали", body="Подробности",
        )
        assert "Specula" in subj
        assert "Цены упали" in subj
        assert "Подробности" in body
        assert "личном кабинете" in body  # ссылка на UI

    def test_critical_severity_prefix(self):
        subj, _ = email_service.format_alert_email(
            title="Боль", body="x", severity="critical",
        )
        assert subj.startswith("[!]")

    def test_product_name_in_subject(self):
        subj, _ = email_service.format_alert_email(
            title="Цены упали", body="b", product_name="Кружка",
        )
        assert "Кружка" in subj

class TestSmtpMode:
    def test_unreachable_host_returns_not_ok(self, monkeypatch):
        monkeypatch.setattr(email_service.settings, "email_mode", "smtp")
        monkeypatch.setattr(email_service.settings, "smtp_host",
                            "smtp.nonexistent.invalid")
        monkeypatch.setattr(email_service.settings, "smtp_port", 2525)
        monkeypatch.setattr(email_service.settings, "smtp_user", "")
        monkeypatch.setattr(email_service.settings, "smtp_password", "")
        monkeypatch.setattr(email_service.settings, "smtp_use_tls", False)
        res = email_service.send_email("u@e.com", "s", "b")
        assert res.ok is False
        assert res.mode == "smtp"
        assert res.detail  # текст ошибки заполнен

    def test_empty_smtp_host_returns_not_ok(self, monkeypatch):
        monkeypatch.setattr(email_service.settings, "email_mode", "smtp")
        monkeypatch.setattr(email_service.settings, "smtp_host", "")
        res = email_service.send_email("u@e.com", "s", "b")
        assert res.ok is False
        assert "configured" in (res.detail or "").lower()

    def test_smtp_path_uses_smtplib(self, monkeypatch):
        """Проверяем, что в SMTP-режиме код пытается обратиться к smtplib.SMTP
        (а не возвращает успех молча)."""
        monkeypatch.setattr(email_service.settings, "email_mode", "smtp")
        monkeypatch.setattr(email_service.settings, "smtp_host", "localhost")
        monkeypatch.setattr(email_service.settings, "smtp_use_tls", False)
        called = {}

        class _FakeSMTP:
            def __init__(self, host, port, timeout=10):
                called["host"] = host
                called["port"] = port

            def __enter__(self): return self

            def __exit__(self, *exc): return False

            def login(self, *a, **kw): called["login"] = True

            def send_message(self, msg): called["sent"] = True

        monkeypatch.setattr(email_service.smtplib, "SMTP", _FakeSMTP)
        res = email_service.send_email("u@e.com", "Hi", "Hello")
        assert res.ok is True
        assert called["host"] == "localhost"
        assert called.get("sent") is True
