"""
Дымовой тест: проверяем, что три слоя рекомендации (калькулятор + аналитика + ML)
собираются в осмысленный ответ на синтетических данных конкурентов.

Запуск:
    cd backend
    source venv/bin/activate
    pip install -r requirements.txt
    python -m pytest tests/ -v
или простой запуск:
    python tests/test_recommendation_smoke.py
"""
from __future__ import annotations

import sys
from pathlib import Path

# Делаем backend/ корнем импортов
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.models.schemas import (
    CompetitorProduct,
    CompetitorsResponse,
    UnitEconomics,
)
from app.services.analytics import build_competitors_response
from app.services.recommendation import recommend_price


def _fake_products(n: int = 40) -> list[CompetitorProduct]:
    """Генерируем правдоподобных конкурентов вокруг цены 1800 ₽."""
    import random
    random.seed(42)
    out: list[CompetitorProduct] = []
    for i in range(n):
        base = 1800 + random.gauss(0, 250)
        price = max(800, base)
        old = price * random.uniform(1.0, 1.3) if random.random() < 0.5 else None
        rating = round(4.0 + random.random(), 1)
        reviews = random.randint(10, 5000)
        out.append(
            CompetitorProduct(
                position=i + 1,
                marketplace="Wildberries",
                name=f"Товар #{i + 1}",
                seller=f"Продавец {i % 10}",
                price=round(price, 0),
                old_price=round(old, 0) if old else None,
                discount_percent=round((1 - price / old) * 100, 1) if old else None,
                rating=rating,
                reviews=reviews,
                url=None,
            )
        )
    return out


def test_full_pipeline():
    products = _fake_products(40)
    comps: CompetitorsResponse = build_competitors_response(
        "iPhone 14", "wildberries", products
    )

    print(f"Спарсено конкурентов: {comps.stats.count}")
    print(f"Цены: min={comps.stats.min}, q1={comps.stats.q1}, "
          f"median={comps.stats.median}, q3={comps.stats.q3}, max={comps.stats.max}")

    econ = UnitEconomics(
        cost_self_cost=800,
        price_per_unit=2000,
        discount_percent=10,
        spp_percent=5,
        warehouse="Коледино",
        width=15,
        height=8,
        length=20,
        ad_cost=50,
        additional_cost=30,
        tax_system="УСН 6%",
        scheme="FBO",
    )

    resp = recommend_price(econ, comps, category="Бытовая техника")

    print("\n── Рекомендация ────────────────────────────")
    print(f"Цена: {resp.recommended_price} ₽")
    print(f"Диапазон Q1–Q3: {resp.competitive_range}")
    print(f"Индекс конкурентности: {resp.competitiveness_index}/10")
    print(f"\nРасклад:")
    print(f"  финальная цена:  {resp.breakdown.price_final} ₽")
    print(f"  комиссия WB:     {resp.breakdown.commission_amount} ₽ ({resp.breakdown.commission_pct}%)")
    print(f"  логистика:       {resp.breakdown.logistics_cost} ₽")
    print(f"  хранение:        {resp.breakdown.storage_cost} ₽")
    print(f"  эквайринг:       {resp.breakdown.acquiring_cost} ₽")
    print(f"  налог:           {resp.breakdown.tax_amount} ₽ ({resp.breakdown.tax_pct}%)")
    print(f"  чистая прибыль:  {resp.breakdown.profit_after_tax} ₽")
    print(f"  рентабельность:  {resp.breakdown.margin_percent}%")
    print(f"  безубыточность:  {resp.breakdown.break_even_price} ₽")

    if resp.ml:
        print(f"\nML: {resp.ml.algorithm} | n={resp.ml.n_train} | "
              f"R²={resp.ml.r2} | MAE={resp.ml.mae} | "
              f"предсказание={resp.ml.market_prediction}")

    print(f"\nСценарии:")
    for sc in resp.scenarios:
        print(f"  {sc.name:8s} {sc.price:7.0f} ₽  "
              f"прибыль={sc.profit_per_unit:6.0f} ₽  "
              f"({sc.margin_percent:5.1f}%)  "
              f"спрос: {sc.expected_demand}, "
              f"конкурентов в сегменте: {sc.competitors_in_segment}")

    print(f"\nReasoning:\n  {resp.reasoning}")

    # Ассерты
    assert resp.recommended_price > 0
    assert comps.stats.q1 <= resp.recommended_price <= comps.stats.q3 * 1.05
    assert 1.0 <= resp.competitiveness_index <= 10.0
    assert len(resp.scenarios) == 3
    assert resp.ml is not None, "ML должен обучиться на 40 товарах"
    assert resp.ml.n_train >= 5


if __name__ == "__main__":
    test_full_pipeline()
    print("\n✓ Smoke test passed")
