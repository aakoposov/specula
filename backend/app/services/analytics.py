"""Аналитика конкурентов: статистика, сегментация, density-scoring, рекомендация цены."""
from __future__ import annotations

import math
from typing import Optional

import numpy as np

from ..models.schemas import (
    BasicStats,
    CompetitorProduct,
    CompetitorsResponse,
    PriceSegment,
)


# ── Базовая статистика ──────────────────────────────────────────────────────

def _basic_stats(prices: list[float]) -> BasicStats:
    if not prices:
        return BasicStats(min=0, max=0, avg=0, median=0, q1=0, q3=0, count=0)
    arr = np.array(prices, dtype=float)
    return BasicStats(
        min=float(arr.min()),
        max=float(arr.max()),
        avg=float(arr.mean()),
        median=float(np.median(arr)),
        q1=float(np.percentile(arr, 25)),
        q3=float(np.percentile(arr, 75)),
        count=int(arr.size),
    )


# ── Сегментация на эконом / средний / премиум ───────────────────────────────

def _segments(prices: list[float], stats: BasicStats) -> list[PriceSegment]:
    """Делит цены на 3 сегмента по квартилям: эконом (<Q1), средний (Q1–Q3), премиум (>Q3)."""
    if not prices:
        return []
    total = len(prices)
    economy = [p for p in prices if p < stats.q1]
    medium = [p for p in prices if stats.q1 <= p <= stats.q3]
    premium = [p for p in prices if p > stats.q3]

    segments: list[PriceSegment] = []
    if economy:
        segments.append(
            PriceSegment(
                name="Эконом",
                min_price=min(economy),
                max_price=max(economy),
                count=len(economy),
                share_percent=round(len(economy) / total * 100, 1),
            )
        )
    if medium:
        segments.append(
            PriceSegment(
                name="Средний",
                min_price=min(medium),
                max_price=max(medium),
                count=len(medium),
                share_percent=round(len(medium) / total * 100, 1),
            )
        )
    if premium:
        segments.append(
            PriceSegment(
                name="Премиум",
                min_price=min(premium),
                max_price=max(premium),
                count=len(premium),
                share_percent=round(len(premium) / total * 100, 1),
            )
        )
    return segments


# ── Density-scoring: вычисление "лучшей" цены ────────────────────────────────

def density_score_recommendation(products: list[CompetitorProduct]) -> Optional[float]:
    """
    Алгоритм рекомендации цены без исторических данных:
        score(bucket) = avg_rating * log(reviews+1) / max(competitors_in_bucket, 1)

    Идея: точка на ценовой шкале, в которой средний продукт высоко оценён,
    собрал много отзывов, но конкурентов в окрестности мало.
    Возвращает середину "победившего" bucket-а.
    """
    valid = [p for p in products if p.price > 0]
    if len(valid) < 3:
        return None

    prices = np.array([p.price for p in valid])
    p_min, p_max = prices.min(), prices.max()
    if p_max == p_min:
        return float(p_min)

    # 8 равных бакетов по диапазону цен
    n_buckets = min(8, max(3, len(valid) // 3))
    bucket_edges = np.linspace(p_min, p_max, n_buckets + 1)

    best_score = -1.0
    best_center: Optional[float] = None

    for i in range(n_buckets):
        lo, hi = bucket_edges[i], bucket_edges[i + 1]
        if i == n_buckets - 1:
            bucket_products = [p for p in valid if lo <= p.price <= hi]
        else:
            bucket_products = [p for p in valid if lo <= p.price < hi]
        if not bucket_products:
            continue

        # Средний рейтинг (если у части нет — трактуем как 4.0)
        ratings = [p.rating if p.rating is not None else 4.0 for p in bucket_products]
        avg_rating = sum(ratings) / len(ratings)

        # Сумма ln(reviews+1) — товары с большим числом отзывов «весомее»
        reviews_sum = sum(math.log((p.reviews or 0) + 1) for p in bucket_products)

        competitors = len(bucket_products)
        score = avg_rating * reviews_sum / competitors

        if score > best_score:
            best_score = score
            best_center = float((lo + hi) / 2)

    return best_center


# ── Индекс конкурентности ────────────────────────────────────────────────────

def competitiveness_index(products: list[CompetitorProduct]) -> float:
    """
    Индекс конкурентности (1–10): насколько ниша забита и насколько силён средний игрок.
    1 = пусто, легко войти; 10 = крайне высокая конкуренция.

    Учитывает: количество товаров, средний рейтинг, медианное число отзывов.
    """
    if not products:
        return 1.0

    # Кол-во конкурентов: 0 → 1, 20+ → 10 (логарифмическая шкала)
    count_score = min(10.0, math.log(len(products) + 1, 2) * 2.5)

    # Средний рейтинг: 3.0 → 0, 5.0 → 10
    ratings = [p.rating for p in products if p.rating is not None]
    if ratings:
        avg_r = sum(ratings) / len(ratings)
        rating_score = max(0.0, min(10.0, (avg_r - 3.0) * 5.0))
    else:
        rating_score = 5.0

    # Медианные отзывы: 0 → 0, 1000+ → 10
    reviews = [p.reviews for p in products if p.reviews is not None]
    if reviews:
        med_rev = float(np.median(reviews))
        reviews_score = min(10.0, math.log(med_rev + 1, 10) * 3.5)
    else:
        reviews_score = 3.0

    # Взвешенное среднее: количество — основной фактор
    total = 0.5 * count_score + 0.25 * rating_score + 0.25 * reviews_score
    return round(min(10.0, max(1.0, total)), 1)


# ── Высокоуровневая сборка ответа ────────────────────────────────────────────

def build_competitors_response(
    query: str,
    marketplace: str,
    products: list[CompetitorProduct],
) -> CompetitorsResponse:
    prices = [p.price for p in products if p.price > 0]
    stats = _basic_stats(prices)
    segments = _segments(prices, stats)

    return CompetitorsResponse(
        query=query,
        marketplace=marketplace,
        products=products,
        stats=stats,
        segments=segments,
    )
