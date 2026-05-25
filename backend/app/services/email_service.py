"""
E-mail-нотификации модуля алертов.

Сервис поддерживает два режима работы, переключаемых через настройку
``settings.email_mode``:

* ``console`` — письмо не отправляется, а печатается в stdout
  (с префиксом ``[EMAIL/console]``). Используется по умолчанию в
  dev-окружении и в автотестах, чтобы не зависеть от внешнего SMTP.
* ``smtp``   — реальная отправка через :mod:`smtplib` с STARTTLS;
  параметры подключения берутся из переменных окружения
  ``SMTP_HOST``, ``SMTP_PORT``, ``SMTP_USER``, ``SMTP_PASSWORD``,
  ``SMTP_USE_TLS``, ``SMTP_FROM`` (см. ``app.config``).

Функция :func:`send_email` всегда возвращает структурированный
:class:`SendResult`, в котором флаг ``ok`` показывает, удалась ли
отправка. Внутренние ошибки SMTP не пробрасываются наружу — это
позволяет интегрировать сервис в фоновые задачи мониторинга без риска
обрушить весь цикл при недоступности почтового сервера.
"""
from __future__ import annotations

import logging
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Optional

from ..config import settings


_logger = logging.getLogger("specula.email")


@dataclass
class SendResult:
    """Результат попытки отправки письма."""

    ok: bool
    mode: str                 # "console" | "smtp"
    detail: Optional[str] = None  # текст ошибки, если ok = False


def _build_message(to: str, subject: str, body: str) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = settings.smtp_from
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body, charset="utf-8")
    return msg


def send_email(to: str, subject: str, body: str) -> SendResult:
    """
    Отправляет e-mail или печатает его в лог в зависимости от режима.

    Параметры:
        to:       адрес получателя
        subject:  тема письма
        body:     тело письма в plain-text

    Возвращает :class:`SendResult` — отправка никогда не пробрасывает
    исключение наружу; все ошибки SMTP логируются и сворачиваются в
    ``ok = False``.
    """
    if not to or "@" not in to:
        return SendResult(ok=False, mode=settings.email_mode, detail="Invalid recipient")

    if settings.email_mode == "console":
        print(
            "[EMAIL/console] "
            f"to={to} subject={subject!r}\n"
            "------------------------------------------------------------\n"
            f"{body}\n"
            "------------------------------------------------------------",
            flush=True,
        )
        return SendResult(ok=True, mode="console")

    # === smtp ===
    if not settings.smtp_host:
        return SendResult(ok=False, mode="smtp", detail="SMTP host is not configured")

    msg = _build_message(to, subject, body)
    try:
        if settings.smtp_use_tls:
            context = ssl.create_default_context()
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
                smtp.ehlo()
                smtp.starttls(context=context)
                smtp.ehlo()
                if settings.smtp_user:
                    smtp.login(settings.smtp_user, settings.smtp_password)
                smtp.send_message(msg)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
                if settings.smtp_user:
                    smtp.login(settings.smtp_user, settings.smtp_password)
                smtp.send_message(msg)
        return SendResult(ok=True, mode="smtp")
    except Exception as exc:  # noqa: BLE001 — намеренно ловим всё
        _logger.warning("SMTP send failed: %s", exc)
        return SendResult(ok=False, mode="smtp", detail=str(exc))


def format_alert_email(*, title: str, body: str, product_name: Optional[str] = None,
                       severity: str = "info") -> tuple[str, str]:
    """
    Готовит пару (subject, body) для оповещения о событии алерта.
    Выделено в отдельную функцию, чтобы единообразно использовать
    как в боевом коде, так и в тестах.
    """
    severity_prefix = {
        "critical": "[!] ",
        "warning":  "[!] ",
        "info":     "",
    }.get(severity, "")
    suffix = f" — {product_name}" if product_name else ""
    subject = f"{severity_prefix}Specula: {title}{suffix}"
    full_body = (
        f"{body}\n\n"
        "Подробности доступны в личном кабинете Specula → раздел «Уведомления».\n"
        "Это автоматическое сообщение, отвечать на него не нужно."
    )
    return subject, full_body
