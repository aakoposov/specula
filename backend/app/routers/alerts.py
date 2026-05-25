"""
HTTP-маршруты модуля алертов.
Маршруты:

* ``GET  /feed``           — постраничная лента алертов пользователя
* ``GET  /unread-count``   — счётчик непрочитанных (для бейджа в сайдбаре)
* ``POST /read``           — пометить алерт прочитанным (по id)
* ``POST /read-all``       — пометить все алерты прочитанными
* ``DELETE /{alert_id}``   — удалить алерт из ленты
* ``GET  /rules``          — текущие правила формирования алертов
* ``PUT  /rules``          — обновить правила (e-mail вкл/выкл, порог, ...)
* ``POST /fire``           — ручное создание алерта (для интеграций/диагностики)
* ``POST /test-email``     — отправка тестового письма самому себе
* ``POST /monitor/run``    — единичный запуск мини-монитора (для отладки)
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..models.schemas import (
    AlertFeedResponse,
    AlertItem,
    AlertRules,
    FireEventRequest,
    TestEmailRequest,
)
from ..services import alerts_service, email_service, monitor
from .auth import get_current_email


router = APIRouter()


@router.get("/feed", response_model=AlertFeedResponse)
async def get_feed(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    only_unread: bool = Query(False),
    email: str = Depends(get_current_email),
) -> AlertFeedResponse:
    items = alerts_service.list_alerts(
        email, limit=limit, offset=offset, only_unread=only_unread,
    )
    total = len(alerts_service.list_alerts(email, limit=10_000, offset=0))
    unread = alerts_service.count_unread(email)
    return AlertFeedResponse(
        items=[AlertItem(**a) for a in items],
        total=total,
        unread=unread,
    )


@router.get("/unread-count")
async def unread_count(email: str = Depends(get_current_email)) -> dict:
    return {"unread": alerts_service.count_unread(email)}


@router.post("/read")
async def mark_read(
    body: dict,
    email: str = Depends(get_current_email),
) -> dict:
    alert_id = body.get("alert_id")
    if not alert_id:
        raise HTTPException(status_code=400, detail="alert_id is required")
    ok = alerts_service.mark_read(email, alert_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Алерт не найден")
    return {"ok": True}


@router.post("/read-all")
async def mark_all_read(email: str = Depends(get_current_email)) -> dict:
    changed = alerts_service.mark_all_read(email)
    return {"ok": True, "changed": changed}


@router.delete("/{alert_id}")
async def delete_alert(
    alert_id: str,
    email: str = Depends(get_current_email),
) -> dict:
    if not alerts_service.delete_alert(email, alert_id):
        raise HTTPException(status_code=404, detail="Алерт не найден")
    return {"ok": True}


@router.get("/rules", response_model=AlertRules)
async def get_rules(email: str = Depends(get_current_email)) -> AlertRules:
    return AlertRules(**alerts_service.get_rules(email))


@router.put("/rules", response_model=AlertRules)
async def put_rules(
    body: AlertRules,
    email: str = Depends(get_current_email),
) -> AlertRules:
    saved = alerts_service.update_rules(email, body.model_dump())
    return AlertRules(**saved)


@router.post("/fire", response_model=Optional[AlertItem])
async def fire(
    body: FireEventRequest,
    email: str = Depends(get_current_email),
) -> Optional[AlertItem]:
    """
    Ручное создание события: используется для интеграций (внешний
    мониторинг, скрипты) и для отладки. Подчиняется правилам
    пользователя (cooldown, enabled_types) точно так же, как
    автоматические алерты от фонового монитора.
    """
    alert = alerts_service.fire_event(
        email,
        type=body.type,
        severity=body.severity,
        title=body.title,
        body=body.body,
        product_id=body.product_id,
        payload=body.payload,
    )
    return AlertItem(**alert) if alert else None


@router.post("/test-email")
async def test_email(
    body: TestEmailRequest,
    email: str = Depends(get_current_email),
) -> dict:
    """Отправляет тестовое письмо текущему пользователю."""
    subject = body.subject or "Specula: тестовое уведомление"
    text = body.body or (
        "Это тестовое письмо от платформы Specula.\n"
        "Если вы видите его в почте — модуль алертов работает корректно."
    )
    result = email_service.send_email(to=email, subject=subject, body=text)
    return {"ok": result.ok, "mode": result.mode, "detail": result.detail}


@router.post("/monitor/run")
async def run_monitor_once(_: str = Depends(get_current_email)) -> dict:
    """
    Единичный запуск фонового монитора по всем пользователям и их
    сохранённым товарам. Возвращает агрегированную статистику.
    """
    return await monitor.run_once()
