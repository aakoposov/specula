"""Диспетчер парсеров по названию маркетплейса."""
from __future__ import annotations

from ..models.schemas import CompetitorProduct
from .wildberries import parse_wildberries
from .yandex_market import parse_yandex_market


async def parse_marketplace(marketplace: str, query: str) -> list[CompetitorProduct]:
    if marketplace == "wildberries":
        return await parse_wildberries(query)
    if marketplace == "yandex_market":
        return await parse_yandex_market(query)
    raise ValueError(f"Неизвестный маркетплейс: {marketplace}")
