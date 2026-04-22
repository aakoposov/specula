"""
Слой 1 рекомендации цены — чистый калькулятор юнит-экономики.

Дано: набор входных параметров селлера (себестоимость, скидки, схема,
склад, габариты, реклама, налог).
Выход: для ЛЮБОЙ цены продажи считает полный расклад (выплата после
комиссии, чистая прибыль, точка безубыточности и т.д.).

Это фундамент — на нём надстраиваются анализ рынка (Слой 2) и ML (Слой 3).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from ..data import wb_tariffs as wb
from ..models.schemas import UnitEconomics


@dataclass
class EconomicsBreakdown:
    """Полный расклад юнит-экономики для одной цены."""

    price: float                      # базовая цена без скидок
    price_final: float                # фактическая цена покупателя (после скидки и СПП)
    revenue: float                    # то же, что price_final (для ясности)

    commission_pct: float             # % комиссии WB с учётом категории и схемы
    commission_amount: float          # ₽ комиссии
    logistics_cost: float             # ₽ логистики на единицу
    storage_cost: float               # ₽ хранения на единицу
    acquiring_cost: float             # ₽ эквайринга
    ad_cost: float                    # ₽ рекламы на единицу
    additional_cost: float            # ₽ прочих расходов

    cost_self_cost: float             # себестоимость единицы

    profit_before_tax: float
    tax_pct: float
    tax_amount: float
    profit_after_tax: float           # чистая прибыль с единицы

    margin_percent: float             # рентабельность: profit_after_tax / price_final * 100
    break_even_price: float           # цена, при которой profit_after_tax = 0

    def as_dict(self) -> dict:
        return {
            "price": round(self.price, 2),
            "price_final": round(self.price_final, 2),
            "revenue": round(self.revenue, 2),
            "commission_pct": self.commission_pct,
            "commission_amount": round(self.commission_amount, 2),
            "logistics_cost": round(self.logistics_cost, 2),
            "storage_cost": round(self.storage_cost, 2),
            "acquiring_cost": round(self.acquiring_cost, 2),
            "ad_cost": round(self.ad_cost, 2),
            "additional_cost": round(self.additional_cost, 2),
            "cost_self_cost": round(self.cost_self_cost, 2),
            "profit_before_tax": round(self.profit_before_tax, 2),
            "tax_pct": self.tax_pct,
            "tax_amount": round(self.tax_amount, 2),
            "profit_after_tax": round(self.profit_after_tax, 2),
            "margin_percent": round(self.margin_percent, 2),
            "break_even_price": round(self.break_even_price, 2),
        }


def compute_breakdown(
    price: float,
    econ: UnitEconomics,
    category: Optional[str] = None,
) -> EconomicsBreakdown:
    """
    Расчёт расклада для конкретной цены `price` (базовая цена без скидок).
    Применяет скидку продавца и СПП, считает все расходы по тарифам WB.
    """
    # 1. Финальная цена для покупателя
    discount = max(0.0, min(100.0, econ.discount_percent)) / 100.0
    spp = max(0.0, min(100.0, econ.spp_percent)) / 100.0
    price_final = price * (1 - discount) * (1 - spp)

    # 2. Комиссия WB
    commission_pct = wb.commission_for(category, econ.scheme)
    commission_amount = price_final * commission_pct / 100.0

    # 3. Логистика
    if econ.scheme == "FBO":
        vol = wb.volume_liters(econ.width, econ.height, econ.length)
        logistics = wb.logistics_cost_fbo(vol, econ.warehouse)
    elif econ.scheme == "DBS":
        logistics = float(econ.delivery_cost or 0.0)
    else:  # FBS, Экспресс
        base = wb.SCHEME_LOGISTICS_BASE.get(econ.scheme, 55.0)
        logistics = base + float(econ.delivery_cost or 0.0)

    # 4. Хранение
    if econ.scheme == "FBO":
        vol = wb.volume_liters(econ.width, econ.height, econ.length)
        storage = wb.storage_cost_fbo(vol)
    else:
        storage = float(econ.monthly_storage_cost or 0.0)

    # 5. Эквайринг
    acquiring = price_final * wb.ACQUIRING_PERCENT / 100.0

    # 6. Реклама + доп.
    ad = float(econ.ad_cost or 0.0)
    add = float(econ.additional_cost or 0.0)

    # 7. Прибыль до налога
    total_costs = (
        econ.cost_self_cost
        + commission_amount
        + logistics
        + storage
        + acquiring
        + ad
        + add
    )
    profit_before_tax = price_final - total_costs

    # 8. Налог (по ставке системы налогообложения, считаем с выручки)
    tax_pct = wb.tax_rate_for(econ.tax_system)
    tax_amount = price_final * tax_pct / 100.0
    profit_after_tax = profit_before_tax - tax_amount

    # 9. Рентабельность
    margin_percent = (profit_after_tax / price_final * 100) if price_final > 0 else 0.0

    # 10. Точка безубыточности (для этой цены): price*(1-d)(1-s) - total_costs - tax = 0
    # => price_break = (total_costs_excl_price_items + fixed_absolute_tax) / ((1-d)(1-s)*(1 - commission_pct/100 - acquiring/100 - tax_pct/100))
    # Упрощаем: считаем break-even цену, при которой profit_after_tax == 0, сохраняя долю скидок
    pct_variable = (commission_pct + wb.ACQUIRING_PERCENT + tax_pct) / 100.0
    fixed_costs = econ.cost_self_cost + logistics + storage + ad + add
    denom = (1 - discount) * (1 - spp) * (1 - pct_variable)
    break_even = fixed_costs / denom if denom > 0 else 0.0

    return EconomicsBreakdown(
        price=price,
        price_final=price_final,
        revenue=price_final,
        commission_pct=commission_pct,
        commission_amount=commission_amount,
        logistics_cost=logistics,
        storage_cost=storage,
        acquiring_cost=acquiring,
        ad_cost=ad,
        additional_cost=add,
        cost_self_cost=econ.cost_self_cost,
        profit_before_tax=profit_before_tax,
        tax_pct=tax_pct,
        tax_amount=tax_amount,
        profit_after_tax=profit_after_tax,
        margin_percent=margin_percent,
        break_even_price=break_even,
    )
