"""Роут /api/price/recommend — комбинирует юнит-экономику и парсинг конкурентов."""
from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter

from ..models.schemas import PriceRecommendRequest, PriceRecommendResponse
from ..parsers.base import AntibotBlocked
from ..parsers.manager import parse_marketplace
from ..services.analytics import build_competitors_response
from ..services.demo_data import generate_demo_products
from ..services.recommendation import recommend_price


logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/recommend", response_model=PriceRecommendResponse)
async def recommend(body: PriceRecommendRequest) -> PriceRecommendResponse:
    # Если фронт уже передал данные конкурентов с первого этапа — используем их,
    # не парсим заново. Это нормальный режим на двухэтапной странице.
    if body.competitors is not None and body.competitors.products:
        logger.info("Using pre-fetched competitors from client (%d products)",
                    len(body.competitors.products))
        return recommend_price(
            body.economics,
            body.competitors,
            category=body.category,
        )

    # Иначе — обычный флоу: парсим, при ошибке — демо.
    demo_reason: Optional[str] = None
    try:
        products = await parse_marketplace(body.marketplace, body.query)
        if not products:
            demo_reason = "empty_parse"
            products = generate_demo_products(body.query, body.marketplace)
    except AntibotBlocked as exc:
        logger.warning("Antibot on %s: %s", body.marketplace, exc)
        demo_reason = "antibot"
        products = generate_demo_products(body.query, body.marketplace)
    except Exception as exc:
        logger.warning("Parse error on %s: %s", body.marketplace, exc)
        demo_reason = "parse_error"
        products = generate_demo_products(body.query, body.marketplace)

    competitors = build_competitors_response(body.query, body.marketplace, products)
    if demo_reason:
        competitors.is_demo = True
        competitors.demo_reason = demo_reason

    return recommend_price(body.economics, competitors, category=body.category)
