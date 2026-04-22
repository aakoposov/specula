"""Роут /api/competitors/search — парсит маркетплейс и возвращает таблицу + статистику."""
from __future__ import annotations

import logging
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query

from ..models.schemas import CompetitorsRequest, CompetitorsResponse
from ..parsers.base import AntibotBlocked
from ..parsers.manager import parse_marketplace
from ..services.analytics import build_competitors_response
from ..services.demo_data import generate_demo_products


logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/search", response_model=CompetitorsResponse)
async def search(body: CompetitorsRequest) -> CompetitorsResponse:
    """POST-вариант: принимает JSON {query, marketplace}."""
    return await _do_search(body.query, body.marketplace)


@router.get("/search", response_model=CompetitorsResponse)
async def search_get(
    query: str = Query(..., min_length=1, max_length=200),
    marketplace: Literal["wildberries", "yandex_market"] = Query(...),
) -> CompetitorsResponse:
    """GET-вариант: удобно дёргать из браузера для отладки."""
    return await _do_search(query, marketplace)


async def _do_search(query: str, marketplace: str) -> CompetitorsResponse:
    """
    Пытаемся спарсить маркетплейс. Если провалились — возвращаем
    демо-данные с is_demo=True, чтобы платформа всегда была
    работоспособной (важно для защиты диплома).
    """
    demo_reason: Optional[str] = None
    try:
        products = await parse_marketplace(marketplace, query)
        if not products:
            demo_reason = "empty_parse"
            products = generate_demo_products(query, marketplace)
    except AntibotBlocked as exc:
        logger.warning("Antibot on %s: %s", marketplace, exc)
        demo_reason = "antibot"
        products = generate_demo_products(query, marketplace)
    except Exception as exc:
        logger.warning("Parse error on %s: %s", marketplace, exc)
        demo_reason = "parse_error"
        products = generate_demo_products(query, marketplace)

    resp = build_competitors_response(query, marketplace, products)
    if demo_reason:
        resp.is_demo = True
        resp.demo_reason = demo_reason
    return resp
