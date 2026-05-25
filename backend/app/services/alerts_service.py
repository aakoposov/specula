"""
Хранение и формирование пользовательских алертов.

Сервис обслуживает три файла, размещаемые в корне ``backend/``:

* ``alerts.json``         — лента событий по пользователю (FIFO);
* ``alert_rules.json``    — правила формирования алертов (per-user);
* ``monitor_snapshots.json`` — последний снимок цен по сохранённым
  товарам, используемый фоновым монитором для расчёта дельты.

Файловое хранилище выбрано из тех же соображений, что и для
``users.json`` / ``products.json``: простота, отсутствие зависимости
от внешней СУБД и достаточная производительность для целевого профиля
нагрузки (одновременная работа единиц-десятков пользователей).
"""
from __future__ import annotations

import json
import threading
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from ..config import settings
from . import email_service


# Лимит ленты — максимум алертов, хранимых для одного пользователя.
# При превышении самые старые алерты вытесняются (FIFO).
ALERTS_PER_USER_LIMIT = 500


_ALERTS_FILE = Path(__file__).resolve().parent.parent.parent / "alerts.json"
_RULES_FILE = Path(__file__).resolve().parent.parent.parent / "alert_rules.json"
_SNAPSHOTS_FILE = Path(__file__).resolve().parent.parent.parent / "monitor_snapshots.json"

# В тестах и при асинхронном фоне доступ к json-файлам синхронизуется
# одним глобальным RLock-ом — этого достаточно, поскольку операции
# чтения/записи короткие и не пересекаются с длительными I/O.
_LOCK = threading.RLock()


# =============================================================================
# Низкоуровневые загрузка/сохранение
# =============================================================================
def _load(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def _save(path: Path, data: dict) -> None:
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# =============================================================================
# Правила (alert rules)
# =============================================================================
_DEFAULT_RULES = {
    "email_enabled": True,
    "in_app_enabled": True,
    "price_change_pct": 5.0,
    "cooldown_minutes": 120,
    "enabled_types": [
        "price_drop", "price_rise", "our_below_q1",
        "our_above_q3", "new_competitor", "monitor_error",
    ],
}


def get_rules(email: str) -> dict:
    """Возвращает правила пользователя, дополняя дефолтными значениями."""
    with _LOCK:
        all_rules = _load(_RULES_FILE)
        user_rules = dict(_DEFAULT_RULES)
        user_rules.update(all_rules.get(email, {}))
        return user_rules


def update_rules(email: str, patch: dict) -> dict:
    """Частичное обновление правил пользователя."""
    with _LOCK:
        all_rules = _load(_RULES_FILE)
        merged = dict(_DEFAULT_RULES)
        merged.update(all_rules.get(email, {}))
        merged.update({k: v for k, v in patch.items() if v is not None})
        all_rules[email] = merged
        _save(_RULES_FILE, all_rules)
        return merged


# =============================================================================
# Лента алертов (in-app feed)
# =============================================================================
def list_alerts(email: str, limit: int = 100, offset: int = 0,
                only_unread: bool = False) -> list[dict]:
    """
    Возвращает срез ленты пользователя: новые сверху. Параметры ``limit``
    и ``offset`` поддерживают постраничную выдачу.
    """
    with _LOCK:
        items = _load(_ALERTS_FILE).get(email, [])
    if only_unread:
        items = [a for a in items if not a.get("is_read")]
    return items[offset:offset + limit]


def count_unread(email: str) -> int:
    with _LOCK:
        items = _load(_ALERTS_FILE).get(email, [])
    return sum(1 for a in items if not a.get("is_read"))


def mark_read(email: str, alert_id: str) -> bool:
    with _LOCK:
        data = _load(_ALERTS_FILE)
        items = data.get(email, [])
        for a in items:
            if a["id"] == alert_id:
                a["is_read"] = True
                _save(_ALERTS_FILE, data)
                return True
    return False


def mark_all_read(email: str) -> int:
    """Помечает все алерты пользователя как прочитанные; возвращает счётчик изменений."""
    with _LOCK:
        data = _load(_ALERTS_FILE)
        items = data.get(email, [])
        changed = 0
        for a in items:
            if not a.get("is_read"):
                a["is_read"] = True
                changed += 1
        if changed:
            _save(_ALERTS_FILE, data)
        return changed


def delete_alert(email: str, alert_id: str) -> bool:
    with _LOCK:
        data = _load(_ALERTS_FILE)
        items = data.get(email, [])
        new_items = [a for a in items if a["id"] != alert_id]
        if len(new_items) == len(items):
            return False
        data[email] = new_items
        _save(_ALERTS_FILE, data)
    return True


# =============================================================================
# Создание алерта (главная точка входа)
# =============================================================================
def _within_cooldown(
    items: list[dict],
    alert_type: str,
    product_id: Optional[str],
    cooldown_minutes: int,
) -> bool:
    """Истинно, если по тому же (type, product_id) уже был алерт в окне cooldown."""
    if cooldown_minutes <= 0:
        return False
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=cooldown_minutes)
    for a in items:
        if a.get("type") != alert_type:
            continue
        if (a.get("product_id") or None) != (product_id or None):
            continue
        try:
            created = datetime.fromisoformat(a["created_at"])
        except (KeyError, ValueError):
            continue
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        if created >= cutoff:
            return True
    return False


def fire_event(
    email: str,
    *,
    type: str,
    title: str,
    body: str,
    severity: str = "info",
    product_id: Optional[str] = None,
    product_name: Optional[str] = None,
    payload: Optional[dict] = None,
    force: bool = False,
) -> Optional[dict]:
    """
    Регистрирует событие в ленте пользователя и при необходимости
    отправляет e-mail-уведомление.

    Логика:
      1. Загружаются правила пользователя.
      2. Если тип события отключён правилом — возвращается ``None`` (no-op).
      3. Если в окне cooldown уже был такой же алерт — возвращается ``None``
         (избежание спама). Параметр ``force=True`` отменяет проверку.
      4. Алерт сохраняется в ленту (in-app), при включённой email-доставке
         запускается :func:`email_service.send_email`.
      5. Возвращается сохранённая запись в виде словаря.
    """
    rules = get_rules(email)

    if type not in rules.get("enabled_types", []):
        return None

    with _LOCK:
        data = _load(_ALERTS_FILE)
        items = data.get(email, [])

        if not force and _within_cooldown(
            items, type, product_id, int(rules.get("cooldown_minutes", 120)),
        ):
            return None

        alert = {
            "id": str(uuid.uuid4()),
            "type": type,
            "severity": severity,
            "title": title,
            "body": body,
            "created_at": _now_iso(),
            "product_id": product_id,
            "product_name": product_name,
            "payload": payload,
            "is_read": False,
            "email_sent": False,
        }

        if not rules.get("in_app_enabled", True):
            # In-app выключен — алерт игнорируем, но e-mail можем послать
            # (отдельный сценарий, на случай если пользователь предпочитает
            # только почту).
            pass
        else:
            items.insert(0, alert)
            if len(items) > ALERTS_PER_USER_LIMIT:
                items = items[:ALERTS_PER_USER_LIMIT]
            data[email] = items
            _save(_ALERTS_FILE, data)

    if rules.get("email_enabled", True):
        subject, full_body = email_service.format_alert_email(
            title=title, body=body, product_name=product_name, severity=severity,
        )
        result = email_service.send_email(to=email, subject=subject, body=full_body)
        if result.ok:
            # Обновим флаг в сохранённой записи
            with _LOCK:
                data = _load(_ALERTS_FILE)
                for a in data.get(email, []):
                    if a["id"] == alert["id"]:
                        a["email_sent"] = True
                        break
                _save(_ALERTS_FILE, data)
            alert["email_sent"] = True

    return alert


# =============================================================================
# Снимки рыночных данных для монитора
# =============================================================================
def get_snapshot(email: str, product_id: str) -> Optional[dict]:
    with _LOCK:
        return _load(_SNAPSHOTS_FILE).get(email, {}).get(product_id)


def save_snapshot(email: str, product_id: str, snapshot: dict) -> None:
    with _LOCK:
        data = _load(_SNAPSHOTS_FILE)
        bucket = data.setdefault(email, {})
        # Добавим временную метку
        snapshot = dict(snapshot)
        snapshot["taken_at"] = _now_iso()
        bucket[product_id] = snapshot
        _save(_SNAPSHOTS_FILE, data)


def delete_snapshot(email: str, product_id: str) -> None:
    with _LOCK:
        data = _load(_SNAPSHOTS_FILE)
        bucket = data.get(email, {})
        if product_id in bucket:
            bucket.pop(product_id, None)
            data[email] = bucket
            _save(_SNAPSHOTS_FILE, data)
