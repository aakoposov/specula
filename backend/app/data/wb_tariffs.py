"""
Снимок тарифов Wildberries на апрель 2026.
"""
from __future__ import annotations

from typing import Optional


CATEGORY_COMMISSION: dict[str, float] = {
    "Автомобильные товары": 17.0,
    "Автоэлектроника": 17.0,
    "Аксессуары": 22.0,
    "Аксессуары для волос": 22.0,
    "Аксессуары для малышей": 19.0,
    "Аксессуары для обуви": 22.0,
    "Алкогольная продукция": 15.0,
    "Белье": 22.0,
    "Белье для малышей": 19.0,
    "Бижутерия": 22.0,
    "Бытовая техника": 15.0,
    "Восстановленные": 15.0,
    "Все для садоводства": 18.0,
    "Головные уборы": 22.0,
    "Детское питание": 11.0,
    "Для праздника": 22.0,
    "Дом": 22.0,
    "Запчасти для авто": 17.0,
    "Здоровье": 16.0,
    "Игровые консоли и игры": 15.0,
    "Игрушки": 19.0,
    "Канцелярские товары": 22.0,
}

DEFAULT_COMMISSION: float = 19.0  # если категория не в словаре


# Основной склад — Коледино (базовый 1.0). Удалённые склады дороже, но
# там и спрос покрывает больше регионов.

WAREHOUSE_MULTIPLIER: dict[str, float] = {
    "Коледино": 1.00,
    "Электросталь": 1.05,
    "Белая дача": 1.00,
    "Белые Столбы": 1.00,
    "Вёшки": 1.00,
    "Екатеринбург - Испытателей 14г": 1.10,
    "Екатеринбург - Перспективный 12": 1.10,
    "Краснодар": 1.15,
    "СЦ Кузнецк": 1.20,
    "Санкт-Петербург Уткина Заводь": 1.05,
    "Санкт-Петербург Шушары": 1.05,
    "Тула": 1.00,
    "Хабаровск": 1.30,
    "Чехов 2": 1.00,
    "Подольск": 1.00,
    "Казань": 1.10,
    "Астана": 1.25,
    "Атакент": 1.25,
}

DEFAULT_WAREHOUSE_MULT: float = 1.10


# FBO  — WB везёт со своего склада, логистика зависит от объёма (рассчитывается ниже)
# FBS  — селлер отгружает на WB, по факту логистика аналогична FBO, но +комиссия
# DBS  — селлер сам доставляет, логистика = стоимость доставки селлера
# Экспресс — быстрая доставка, дороже

SCHEME_LOGISTICS_BASE: dict[str, float] = {
    "FBO": 44.0,          # базовый тариф за 0–0.1л на Коледино
    "FBS": 55.0,
    "DBS": 0.0,           # селлер указывает свою стоимость доставки
    "Экспресс": 95.0,
}

# Коэффициенты для комиссии WB: FBO базовая, остальные дороже
SCHEME_COMMISSION_ADDON: dict[str, float] = {
    "FBO": 0.0,
    "FBS": 2.0,
    "DBS": 3.0,
    "Экспресс": 1.5,
}

# Дополнительная плата за каждый литр свыше 1-го (FBO)
LOGISTICS_PER_EXTRA_LITER: float = 9.5

# Хранение FBO — ₽ за литр в сутки (ориентир; для диплома усредняем 0.15)
STORAGE_RATE_PER_LITER_PER_DAY: float = 0.15


TAX_RATES: dict[str, float] = {
    "УСН 1%": 1.0,
    "УСН 6%": 6.0,
    "УСН 7%": 7.0,
    "УСН 15%": 15.0,
    "ОСНО 20%": 20.0,
}

DEFAULT_TAX_RATE: float = 6.0


ACQUIRING_PERCENT: float = 1.5  # 1.5% с каждой продажи


def commission_for(category: Optional[str], scheme: str) -> float:
    """Итоговый % комиссии WB с учётом категории и схемы работы."""
    base = CATEGORY_COMMISSION.get(category or "", DEFAULT_COMMISSION)
    addon = SCHEME_COMMISSION_ADDON.get(scheme, 0.0)
    return round(base + addon, 2)


def warehouse_multiplier_for(warehouse: Optional[str]) -> float:
    if not warehouse:
        return 1.0
    return WAREHOUSE_MULTIPLIER.get(warehouse, DEFAULT_WAREHOUSE_MULT)


def tax_rate_for(tax_system: Optional[str]) -> float:
    return TAX_RATES.get(tax_system or "", DEFAULT_TAX_RATE)


def volume_liters(width: Optional[float], height: Optional[float], length: Optional[float]) -> float:
    """Объём в литрах из габаритов в сантиметрах."""
    if not (width and height and length):
        return 1.0  # по умолчанию — 1 литр
    return round((width * height * length) / 1000.0, 3)


def logistics_cost_fbo(
    volume_l: float,
    warehouse: Optional[str],
) -> float:
    """Стоимость логистики FBO = база + дельта за каждый литр свыше 1, с коэф. склада."""
    base = SCHEME_LOGISTICS_BASE["FBO"]
    extra = max(0.0, volume_l - 1.0) * LOGISTICS_PER_EXTRA_LITER
    return round((base + extra) * warehouse_multiplier_for(warehouse), 2)


def storage_cost_fbo(volume_l: float, days: int = 30) -> float:
    """Ежемесячное хранение FBO из расчёта объёма и тарифа за литр/сутки."""
    return round(volume_l * STORAGE_RATE_PER_LITER_PER_DAY * days, 2)
