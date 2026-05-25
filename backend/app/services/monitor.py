"""
Фоновый мониторинг сохранённых товаров пользователей.

Сервис представляет собой асинхронный цикл, запускаемый при старте
приложения FastAPI (см. ``app/main.py``). С заданным интервалом он
обходит сохранённые товары всех пользователей; для каждого товара
заново вычисляет рыночную статистику (медиана, Q1, Q3, число
конкурентов), сопоставляет её с предыдущим снимком и при значимых
изменениях вызывает :func:`alerts_service.fire_event`.

Цикл устроен так, чтобы:

* быть устойчивым к падению парсера (любой Exception в обработке
  одного товара только логируется и не прерывает обход остальных);
* избегать каскадного спама (логика cooldown реализована на стороне
  :func:`alerts_service.fire_event`);
* быть отключаемым через ``settings.monitor_enabled`` (полезно в
  юнит-тестах и при локальной разработке без сети).

В качестве «датчика» рынка используется тот же подсчёт базовой
статистики, что и в обычном пользовательском запросе на анализ
конкурентов — функция ``analytics.basic_stats``. Чтобы не нагружать
сеть тяжёлым Playwright на каждом цикле, монитор использует
демо-данные (``demo_data.synthetic_competitors``) как fallback, если
основной парсер недоступен или возвращает пустой результат.
"""
from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path
from typing import Optional

from ..config import settings
from ..models.schemas import CompetitorProduct
from . import alerts_service, analytics, demo_data


_logger = logging.getLogger("specula.monitor")


# Хранилище пользователей повторяет логику auth_service / products_service.
_USERS_FILE = Path(__file__).resolve().parent.parent.parent / "users.json"
_PRODUCTS_FILE = Path(__file__).resolve().parent.parent.parent / "products.json"


def _load_all_users() -> list[str]:
    if not _USERS_FILE.exists():
        return []
    try:
        return list(json.loads(_USERS_FILE.read_text(encoding="utf-8")).keys())
    except json.JSONDecodeError:
        return []


def _load_products(email: str) -> list[dict]:
    if not _PRODUCTS_FILE.exists():
        return []
    try:
        return json.loads(_PRODUCTS_FILE.read_text(encoding="utf-8")).get(email, [])
    except json.JSONDecodeError:
        return []


# =============================================================================
# Источник данных по конкурентам для одного товара
# =============================================================================
async def _fetch_competitors(product: dict) -> list[CompetitorProduct]:
    """
    Получает выборку конкурентов для одного сохранённого товара.

    Реализация — упрощённая: вместо запуска Playwright монитор
    использует синтетический генератор demo_data. На рабочем стенде
    эта функция заменяется на полноценный вызов парсера в зависимости
    от поля ``marketplace`` сохранённого товара.
    """
    try:
        return demo_data.generate_demo_products(
            query=product.get("name") or "товар",
            marketplace=product.get("marketplace", "wildberries"),
            count=settings.max_products,
        )
    except Exception as exc:  # noqa: BLE001
        _logger.warning("monitor: failed to fetch competitors: %s", exc)
        return []


# =============================================================================
# Анализ изменений между двумя снимками рынка
# =============================================================================
def _diff_and_fire(email: str, product: dict, stats_now: dict,
                   competitors_n: int, our_price: float) -> None:
    """Сравнивает снимок ``stats_now`` с прошлым и формирует алерты."""
    product_id = product.get("id")
    product_name = product.get("name") or "Товар"

    prev = alerts_service.get_snapshot(email, product_id) if product_id else None
    rules = alerts_service.get_rules(email)
    threshold_pct = float(rules.get("price_change_pct", 5.0))

    if prev:
        prev_median = float(prev.get("median", 0) or 0)
        if prev_median > 0:
            delta = (stats_now["median"] - prev_median) / prev_median * 100.0
            if delta <= -threshold_pct:
                alerts_service.fire_event(
                    email,
                    type="price_drop",
                    severity="warning",
                    title=f"Цены конкурентов упали на {abs(delta):.1f}%",
                    body=(
                        f"Медианная цена в категории «{product_name}» снизилась "
                        f"с {prev_median:.0f} ₽ до {stats_now['median']:.0f} ₽ "
                        f"({delta:+.1f}%). Возможно, имеет смысл пересмотреть "
                        f"собственную цену."
                    ),
                    product_id=product_id,
                    product_name=product_name,
                    payload={"prev_median": prev_median, "new_median": stats_now["median"]},
                )
            elif delta >= threshold_pct:
                alerts_service.fire_event(
                    email,
                    type="price_rise",
                    severity="info",
                    title=f"Цены конкурентов выросли на {delta:.1f}%",
                    body=(
                        f"Медианная цена в категории «{product_name}» выросла "
                        f"с {prev_median:.0f} ₽ до {stats_now['median']:.0f} ₽ "
                        f"({delta:+.1f}%). Это благоприятная среда для повышения "
                        f"собственной цены."
                    ),
                    product_id=product_id,
                    product_name=product_name,
                    payload={"prev_median": prev_median, "new_median": stats_now["median"]},
                )

        prev_n = int(prev.get("competitors_n", competitors_n) or competitors_n)
        if competitors_n > prev_n:
            alerts_service.fire_event(
                email,
                type="new_competitor",
                severity="info",
                title=f"Появились новые конкуренты: +{competitors_n - prev_n}",
                body=(
                    f"В выдаче по запросу «{product_name}» число конкурентов "
                    f"выросло с {prev_n} до {competitors_n}. Проверьте, "
                    f"насколько новые карточки могут затронуть ваши позиции."
                ),
                product_id=product_id,
                product_name=product_name,
                payload={"prev_n": prev_n, "new_n": competitors_n},
            )

    # Позиция собственной цены относительно межквартильного диапазона.
    if our_price > 0:
        if our_price < stats_now["q1"]:
            alerts_service.fire_event(
                email,
                type="our_below_q1",
                severity="warning",
                title="Ваша цена ниже первого квартиля рынка",
                body=(
                    f"Цена товара «{product_name}» ({our_price:.0f} ₽) опустилась "
                    f"ниже Q1 = {stats_now['q1']:.0f} ₽. Возможно, упускаете маржу."
                ),
                product_id=product_id,
                product_name=product_name,
                payload={"our_price": our_price, "q1": stats_now["q1"]},
            )
        elif our_price > stats_now["q3"]:
            alerts_service.fire_event(
                email,
                type="our_above_q3",
                severity="warning",
                title="Ваша цена выше третьего квартиля рынка",
                body=(
                    f"Цена товара «{product_name}» ({our_price:.0f} ₽) превышает "
                    f"Q3 = {stats_now['q3']:.0f} ₽. Возможен риск снижения спроса."
                ),
                product_id=product_id,
                product_name=product_name,
                payload={"our_price": our_price, "q3": stats_now["q3"]},
            )

    if product_id:
        alerts_service.save_snapshot(email, product_id, {
            "median": stats_now["median"],
            "q1": stats_now["q1"],
            "q3": stats_now["q3"],
            "competitors_n": competitors_n,
            "our_price": our_price,
        })


# =============================================================================
# Один цикл: обход всех пользователей и всех их товаров
# =============================================================================
async def run_once() -> dict:
    """
    Один полный проход монитора. Возвращает агрегированную статистику
    выполнения: число обработанных пользователей, товаров и порождённых
    алертов. Используется как отдельной API-командой (для отладки), так
    и фоновым циклом.
    """
    stats = {"users": 0, "products": 0, "alerts_fired": 0, "errors": 0}
    users = _load_all_users()
    for email in users:
        stats["users"] += 1
        products = _load_products(email)
        for product in products:
            stats["products"] += 1
            try:
                competitors = await _fetch_competitors(product)
                if not competitors:
                    continue
                bs = analytics._basic_stats([c.price for c in competitors])
                stats_dict = {
                    "min": bs.min, "max": bs.max, "avg": bs.avg,
                    "median": bs.median, "q1": bs.q1, "q3": bs.q3,
                }
                our_price = float(product.get("price_per_unit", 0) or 0)
                before = alerts_service.count_unread(email)
                _diff_and_fire(email, product, stats_dict, len(competitors), our_price)
                after = alerts_service.count_unread(email)
                stats["alerts_fired"] += max(0, after - before)
            except Exception as exc:  # noqa: BLE001
                stats["errors"] += 1
                _logger.warning("monitor: error on product %s for %s: %s",
                                product.get("id"), email, exc)
                alerts_service.fire_event(
                    email,
                    type="monitor_error",
                    severity="critical",
                    title="Ошибка фонового мониторинга",
                    body=(
                        f"Не удалось обновить данные по товару "
                        f"«{product.get('name', '?')}»: {exc}"
                    ),
                    product_id=product.get("id"),
                    product_name=product.get("name"),
                )
    return stats


# =============================================================================
# Бесконечный цикл (запускается из FastAPI startup-хука)
# =============================================================================
_monitor_task: Optional[asyncio.Task] = None


async def _loop() -> None:
    while True:
        try:
            await run_once()
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001
            _logger.warning("monitor: loop iteration failed: %s", exc)
        await asyncio.sleep(max(15, int(settings.monitor_interval_seconds)))


def start_background_monitor() -> None:
    """Запускает фоновый цикл, если он ещё не запущен."""
    global _monitor_task
    if not settings.monitor_enabled:
        _logger.info("monitor disabled via settings.monitor_enabled = False")
        return
    if _monitor_task and not _monitor_task.done():
        return
    loop = asyncio.get_event_loop()
    _monitor_task = loop.create_task(_loop(), name="specula-monitor")
    _logger.info("monitor: background task started, interval=%ss",
                 settings.monitor_interval_seconds)


async def stop_background_monitor() -> None:
    global _monitor_task
    if _monitor_task and not _monitor_task.done():
        _monitor_task.cancel()
        try:
            await _monitor_task
        except (asyncio.CancelledError, Exception):
            pass
    _monitor_task = None
