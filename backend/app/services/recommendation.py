"""
Модуль рекомендации оптимальной цены.

Объединяет три слоя:
    1. Детерминированный калькулятор юнит-экономики (unit_economics.py)
       — считает реальную прибыль для любой цены по тарифам WB.
    2. Дескриптивный анализ рынка (analytics.py)
       — квартили Q1/Q3, три сегмента, индекс конкурентности.
    3. ML-регрессия на спарсенных конкурентах (ml_model.py)
       — предсказание рыночной цены как «проба на спрос».

Итоговая рекомендуемая цена — это argmax объединённого score на отрезке
цен [Q1, Q3] с шагом 1%. Три сценария (эконом/средний/премиум) строятся
отдельно на Q1, медиане и Q3 с полным расчётом прибыли для каждого.
"""
from __future__ import annotations

import math
from typing import Optional

import numpy as np

from ..models.schemas import (
    CompetitorsResponse,
    EconomicsBreakdownOut,
    MLMetrics,
    PriceRecommendResponse,
    Scenario,
    UnitEconomics,
)
from .analytics import competitiveness_index, density_score_recommendation
from .ml_model import MarketModel, train_market_model
from .unit_economics import EconomicsBreakdown, compute_breakdown


# ── Вспомогательные ─────────────────────────────────────────────────────────

def _count_in_range(prices: list[float], lo: float, hi: float) -> int:
    return sum(1 for p in prices if lo <= p <= hi)


def _demand_label(density_rank: float) -> str:
    """Качественная оценка спроса по плотности конкурентов в сегменте."""
    if density_rank >= 0.6:
        return "высокий"
    if density_rank >= 0.3:
        return "средний"
    return "низкий"


def _scenario_for_price(
    name: str,
    price: float,
    economics: UnitEconomics,
    category: Optional[str],
    competitor_prices: list[float],
    seg_lo: float,
    seg_hi: float,
    max_competitors_any_segment: int,
) -> Scenario:
    bd = compute_breakdown(price, economics, category)
    count_in_seg = _count_in_range(competitor_prices, seg_lo, seg_hi)
    density = count_in_seg / max_competitors_any_segment if max_competitors_any_segment else 0
    return Scenario(
        name=name,
        price=round(price, 2),
        profit_per_unit=round(bd.profit_after_tax, 2),
        margin_percent=round(bd.margin_percent, 2),
        break_even_price=round(bd.break_even_price, 2),
        competitors_in_segment=count_in_seg,
        expected_demand=_demand_label(density),
    )


def _breakdown_to_out(bd: EconomicsBreakdown) -> EconomicsBreakdownOut:
    return EconomicsBreakdownOut(**bd.as_dict())


# ── Главный алгоритм оптимизации ────────────────────────────────────────────

def _optimize_price(
    economics: UnitEconomics,
    category: Optional[str],
    competitor_prices: list[float],
    ml: Optional[MarketModel],
    q1: float,
    q3: float,
    density_center: Optional[float],
) -> float:
    """
    Подбирает оптимальную цену как argmax объединённого score в диапазоне [Q1, Q3].

    score(price) = margin_score × demand_score − competition_penalty

    Где:
      • margin_score   — нормализованная чистая прибыль от калькулятора
      • demand_score   — близость цены к предсказанию ML (gaussian ядро)
      • penalty        — доля конкурентов в ±7% окрестности цены
    """
    if q3 <= q1:
        return density_center or economics.price_per_unit or q1

    # Сетка цен — 50 точек между Q1 и Q3
    candidates = np.linspace(q1, q3, 50)

    # Предсказание ML (если модель обучена)
    ml_target = ml.predict() if ml else float(np.median(candidates))

    prices_arr = np.array(competitor_prices) if competitor_prices else np.array([])

    best_score = -1e18
    best_price = float(candidates[len(candidates) // 2])

    # Находим масштаб маржи для нормализации
    test_profits = [
        compute_breakdown(p, economics, category).profit_after_tax for p in candidates
    ]
    max_profit = max(test_profits) if test_profits else 1.0
    min_profit = min(test_profits) if test_profits else 0.0
    profit_range = max(1.0, max_profit - min_profit)

    for price, profit in zip(candidates, test_profits):
        # 1. Margin score: 0..1
        margin_score = max(0.0, (profit - min_profit) / profit_range)

        # 2. Demand score: gaussian вокруг ML-предсказания, sigma = 15% диапазона
        sigma = max(1.0, (q3 - q1) * 0.15)
        demand_score = math.exp(-((price - ml_target) ** 2) / (2 * sigma ** 2))

        # 3. Competition penalty: сколько конкурентов в ±7%
        if prices_arr.size:
            near = np.sum(np.abs(prices_arr - price) <= price * 0.07)
            penalty = near / prices_arr.size
        else:
            penalty = 0.0

        # Итоговая формула — маржа важнее всего, спрос — бонус, конкуренция — штраф
        score = 0.55 * margin_score + 0.35 * demand_score - 0.30 * penalty

        if score > best_score:
            best_score = score
            best_price = float(price)

    return best_price


# ── Построение текстового обоснования ───────────────────────────────────────

def _build_reasoning(
    recommended: float,
    q1: float,
    q3: float,
    median: float,
    competitiveness: float,
    bd: EconomicsBreakdown,
    ml: Optional[MarketModel],
) -> str:
    lines: list[str] = []
    lines.append(
        f"Рекомендованная цена — {recommended:.0f} ₽. "
        f"Она лежит в конкурентном диапазоне {q1:.0f}–{q3:.0f} ₽ (медиана рынка {median:.0f} ₽)."
    )
    if ml:
        pred = ml.predict()
        lines.append(
            f"ML-модель ({ml.features_used[:2]}, R²={ml.r2}, MAE={ml.mae:.0f} ₽) "
            f"оценивает рыночную цену для вашего товара ≈ {pred:.0f} ₽."
        )
    lines.append(
        f"При этой цене чистая прибыль с единицы: {bd.profit_after_tax:.0f} ₽ "
        f"(рентабельность {bd.margin_percent:.1f}%). "
        f"Точка безубыточности по цене — {bd.break_even_price:.0f} ₽."
    )
    lines.append(
        f"Индекс конкурентности рынка — {competitiveness}/10. "
        + ("Ниша забита — важно выделяться карточкой и рейтингом." if competitiveness >= 7
           else "Ниша умеренная, есть возможность для входа." if competitiveness >= 4
           else "Ниша свободная — входите смело.")
    )
    return " ".join(lines)


# ── Публичная точка входа ───────────────────────────────────────────────────

def recommend_price(
    economics: UnitEconomics,
    competitors: CompetitorsResponse,
    category: Optional[str] = None,
) -> PriceRecommendResponse:
    stats = competitors.stats
    prices = [p.price for p in competitors.products if p.price > 0]

    # Слой 3 — ML
    ml_model = train_market_model(competitors.products)

    # Слой 2 — density-scoring как «запасной» центр тяжести
    density_center = density_score_recommendation(competitors.products)

    # Основная оптимизация
    recommended = _optimize_price(
        economics=economics,
        category=category,
        competitor_prices=prices,
        ml=ml_model,
        q1=stats.q1,
        q3=stats.q3,
        density_center=density_center,
    )

    # Расклад юнит-экономики для рекомендованной цены
    bd = compute_breakdown(recommended, economics, category)

    # Три сценария — плотности нужны для метки спроса
    counts = [
        _count_in_range(prices, stats.min, stats.q1),
        _count_in_range(prices, stats.q1, stats.q3),
        _count_in_range(prices, stats.q3, stats.max),
    ]
    max_segment = max(counts) if counts else 1

    scenarios = [
        _scenario_for_price(
            "Эконом",
            stats.q1,
            economics,
            category,
            prices,
            stats.min,
            stats.q1,
            max_segment,
        ),
        _scenario_for_price(
            "Средний",
            stats.median,
            economics,
            category,
            prices,
            stats.q1,
            stats.q3,
            max_segment,
        ),
        _scenario_for_price(
            "Премиум",
            stats.q3,
            economics,
            category,
            prices,
            stats.q3,
            stats.max,
            max_segment,
        ),
    ]

    comp_index = competitiveness_index(competitors.products)
    reasoning = _build_reasoning(
        recommended=recommended,
        q1=stats.q1,
        q3=stats.q3,
        median=stats.median,
        competitiveness=comp_index,
        bd=bd,
        ml=ml_model,
    )

    ml_out: Optional[MLMetrics] = None
    if ml_model:
        ml_out = MLMetrics(
            algorithm="Ridge Regression (sklearn)",
            r2=ml_model.r2,
            mae=ml_model.mae,
            n_train=ml_model.n_train,
            features=ml_model.features_used,
            market_prediction=round(ml_model.predict(), 2),
        )

    return PriceRecommendResponse(
        recommended_price=round(recommended, 2),
        competitive_range=(round(stats.q1, 2), round(stats.q3, 2)),
        scenarios=scenarios,
        competitiveness_index=comp_index,
        reasoning=reasoning,
        breakdown=_breakdown_to_out(bd),
        ml=ml_out,
        competitors=competitors,
    )
