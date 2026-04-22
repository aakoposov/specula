"""Парсер Wildberries на Playwright + Chromium."""
from __future__ import annotations

import re
from typing import Optional

from playwright.async_api import Locator

from ..models.schemas import CompetitorProduct
from .base import BaseMarketplaceParser, ParserSelectors
from .common import calc_discount_pct, clean_price, extract_number, safe_attr, safe_text, to_float


class WildberriesParser(BaseMarketplaceParser):
    name = "Wildberries"
    url = "https://www.wildberries.ru"
    # Прямой URL поиска WB — надёжнее чем кликать по строке на главной.
    search_url_template = "https://www.wildberries.ru/catalog/0/search.aspx?search={query}"

    selectors = ParserSelectors(
        search=[
            'input#searchInput',
            'input[id="searchInput"]',
            'input[name="search"]',
            'input[name="searchQuery"]',
            'input.search-catalog__input',
            'input[placeholder*="Найти"]',
            'input[placeholder*="Искать"]',
            'input[placeholder*="товары"]',
            'input[placeholder*="Поиск"]',
            'input[type="search"]',
            'input[class*="search-cat"]',
            'input[class*="searchInput"]',
            'input[class*="Search"]',
            '[data-link*="search"] input',
            'form[action*="catalog"] input',
            'header input[type="text"]',
        ],
        card=[
            'article.product-card',
            'div.product-card',
            'li.product-card',
            'article[class*="product-card"]',
            'div[class*="product-card"]',
            '[data-nm-id]',
        ],
    )

    SEL_NAME = [
        '.product-card__name',
        'span.product-card__name',
        'a.product-card__link span',
        '.goods-name',
    ]
    SEL_BRAND = [
        '.product-card__brand',
        '.brand-name',
        '.product-card__supplier-name',
    ]
    SEL_SELLER = [
        '.product-card__supplier',
        '.product-card__sold-by',
        '[class*="supplier"]',
        '.sold-by__name',
    ]
    SEL_PRICE = [
        '.price__lower-price',
        'ins.price__lower-price',
        '.lower-price',
        '[class*="lower-price"]',
    ]
    SEL_OLD_PRC = [
        '.price__old-price',
        'del.price__old',
        '.old-price',
        '[class*="old-price"]',
        'del',
    ]
    SEL_DISC = [
        '.price__sale',
        '.discount',
        '[class*="discount"]',
        '[class*="sale"]',
        '.badge-sale',
    ]
    SEL_RATING = [
        '.product-card__rating-wrap .product-card__rating',
        '.rating__stars-icon',
        '[class*="rating"]',
    ]
    SEL_REVIEWS = [
        '.product-card__count',
        '.product-card__comments-count',
        '[class*="count"]',
        'span.count',
    ]

    async def _extract_product(self, card: Locator, position: int) -> Optional[CompetitorProduct]:
        name = await safe_text(card, *self.SEL_NAME)
        brand = await safe_text(card, *self.SEL_BRAND)
        full_name = (
            f"{brand} / {name}"
            if brand and name and brand.lower() not in name.lower()
            else name
        )

        seller = await safe_text(card, *self.SEL_SELLER) or None

        price_raw = await safe_text(card, *self.SEL_PRICE)
        old_price_raw = await safe_text(card, *self.SEL_OLD_PRC)

        price = to_float(clean_price(price_raw))
        old_price = to_float(clean_price(old_price_raw))

        # Скидка: сначала ищем badge с явным %, затем считаем
        disc_badge = await safe_text(card, *self.SEL_DISC)
        disc_match = re.search(r"(\d+)\s*%", disc_badge)
        if disc_match:
            discount_pct: Optional[float] = float(disc_match.group(1))
        else:
            discount_pct = calc_discount_pct(price, old_price)

        rating_raw = await safe_text(card, *self.SEL_RATING)
        rating = to_float(extract_number(rating_raw))

        reviews_raw = await safe_text(card, *self.SEL_REVIEWS)
        reviews_digits = re.sub(r"[^\d]", "", reviews_raw)
        reviews = int(reviews_digits) if reviews_digits else None

        # URL
        url = await safe_attr(card, "href", "a")
        if url and not url.startswith("http"):
            url = "https://www.wildberries.ru" + url

        if not full_name or price is None:
            return None

        return CompetitorProduct(
            position=position,
            marketplace=self.name,
            name=full_name,
            seller=seller,
            price=price,
            old_price=old_price,
            discount_percent=discount_pct,
            rating=rating,
            reviews=reviews,
            url=url or None,
        )


async def parse_wildberries(query: str) -> list[CompetitorProduct]:
    return await WildberriesParser().parse(query)
