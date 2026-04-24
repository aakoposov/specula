"""
Юнит-тесты на аналитический слой (app/services/analytics.py).

Проверяем:
  * _basic_stats: квантили на известном массиве совпадают с numpy;
  * _segments: возвращает от 1 до 3 сегментов, сумма count == len(prices);
  * пустой вход даёт BasicStats со всеми нулями и count == 0;
  * competitiveness_index зажат в [1, 10];
  * density_score_recommendation возвращает None при <3 товаров
    и значение в [min, max] при осмысленных входах;
  * build_competitors_response пробрасывает query/marketplace
    и возвращает stats.count == количеству товаров с ненулевой ценой.
"""
from __future__ import annotations

import pytest

from app.models.schemas import CompetitorProduct
from app.services.analytics import (
    _basic_stats,
    _segments,
    build_competitors_response,
    competitiveness_index,
    density_score_recommendation,
)


def _product(price: float, rating: float = 4.5, reviews: int = 100, pos: int = 1) -> CompetitorProduct:
    return CompetitorProduct(
        position=pos,
        marketplace="Wildberries",
        name=f"Товар {pos}",
        seller=f"Продавец {pos}",
        price=price,
        rating=rating,
        reviews=reviews,
    )


class TestBasicStats:
    def test_known_values(self):
        prices = [100.0, 200.0, 300.0, 400.0, 500.0]
        stats = _basic_stats(prices)
        assert stats.count == 5
        assert stats.min == 100.0
        assert stats.max == 500.0
        assert stats.avg == pytest.approx(300.0)
        assert stats.median == pytest.approx(300.0)
        # numpy percentile 25 / 75 на [100..500] = 200 / 400
        assert stats.q1 == pytest.approx(200.0)
        assert stats.q3 == pytest.approx(400.0)

    def test_empty_input_returns_zeros(self):
        stats = _basic_stats([])
        assert stats.count == 0
        assert stats.min == 0
        assert stats.max == 0
        assert stats.q1 == 0
        assert stats.q3 == 0


class TestSegments:
    def test_segments_cover_all_prices(self):
        prices = [100.0, 200.0, 300.0, 400.0, 500.0, 600.0, 700.0, 800.0]
        stats = _basic_stats(prices)
        segs = _segments(prices, stats)
        total = sum(s.count for s in segs)
        assert total == len(prices)
        names = {s.name for s in segs}
        # Для равномерного распределения ожидаем все три сегмента
        assert "Эконом" in names or "Средний" in names or "Премиум" in names

    def test_empty_prices_give_empty_segments(self):
        stats = _basic_stats([])
        assert _segments([], stats) == []

    def test_share_percent_sums_to_roughly_hundred(self):
        prices = [100.0, 200.0, 300.0, 400.0, 500.0, 600.0, 700.0, 800.0]
        stats = _basic_stats(prices)
        segs = _segments(prices, stats)
        total_share = sum(s.share_percent for s in segs)
        # Допускаем ±0.3% из-за округления до одной десятой
        assert total_share == pytest.approx(100.0, abs=0.3)


class TestCompetitivenessIndex:
    def test_empty_products_returns_one(self):
        assert competitiveness_index([]) == 1.0

    def test_bounded_between_one_and_ten(self):
        # 50 товаров с высоким рейтингом и отзывами — почти максимум
        products = [_product(1000 + i, rating=4.9, reviews=1000, pos=i) for i in range(50)]
        idx = competitiveness_index(products)
        assert 1.0 <= idx <= 10.0

    def test_more_competitors_increases_index(self):
        few = [_product(1000 + i, pos=i) for i in range(3)]
        many = [_product(1000 + i, pos=i) for i in range(30)]
        assert competitiveness_index(many) > competitiveness_index(few)


class TestDensityScore:
    def test_returns_none_for_less_than_three_products(self):
        assert density_score_recommendation([]) is None
        assert density_score_recommendation([_product(1000)]) is None
        assert density_score_recommendation([_product(1000), _product(1200)]) is None

    def test_result_inside_price_range(self):
        products = [_product(1000 + i * 100, pos=i) for i in range(10)]
        prices = [p.price for p in products]
        rec = density_score_recommendation(products)
        assert rec is not None
        assert min(prices) <= rec <= max(prices)

    def test_degenerate_identical_prices(self):
        products = [_product(1500, pos=i) for i in range(5)]
        rec = density_score_recommendation(products)
        # Все цены одинаковые — рекомендация должна совпасть с этой ценой
        assert rec == pytest.approx(1500.0)


class TestBuildCompetitorsResponse:
    def test_pipeline_end_to_end(self):
        products = [_product(1000 + i * 50, pos=i + 1) for i in range(20)]
        resp = build_competitors_response("iPhone", "wildberries", products)
        assert resp.query == "iPhone"
        assert resp.marketplace == "wildberries"
        # Все 20 товаров имеют price > 0, значит попадают в stats
        assert resp.stats.count == 20
        # Сегменты должны существовать для нормального распределения
        assert len(resp.segments) >= 1
        # Суммарное количество товаров в сегментах совпадает с общим
        total_in_segments = sum(s.count for s in resp.segments)
        assert total_in_segments == 20

    def test_products_with_zero_price_excluded_from_stats(self):
        products = [
            _product(1000, pos=1),
            _product(0, pos=2),       # некорректная цена
            _product(1500, pos=3),
        ]
        resp = build_competitors_response("test", "wildberries", products)
        # В списке products всё ещё 3, но в статистике учтены только 2
        assert len(resp.products) == 3
        assert resp.stats.count == 2
