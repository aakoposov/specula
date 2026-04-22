"""Парсер Яндекс.Маркета на Playwright + Chromium."""
from __future__ import annotations

import re
from typing import Optional

from playwright.async_api import Locator, Page

from ..models.schemas import CompetitorProduct
from .base import BaseMarketplaceParser, ParserSelectors
from .common import (
    calc_discount_pct,
    clean_price,
    extract_number,
    hdelay,
    safe_attr,
    safe_text,
    to_float,
)


class YandexMarketParser(BaseMarketplaceParser):
    name = "Яндекс Маркет"
    url = "https://market.yandex.ru"
    # Прямой URL поиска ЯМ
    search_url_template = "https://market.yandex.ru/search?text={query}"

    selectors = ParserSelectors(
        search=[
            'input[id*="header-search"]',
            'input[placeholder*="Искать"]',
            'input[placeholder*="искать"]',
            'input[data-auto="search-input"]',
            'input[class*="SearchField"]',
            'input[type="text"]',
        ],
        card=[
            'article[data-zone-name="snippet"]',
            '[data-zone-name="productSnippet"]',
            '[data-apiary-widget-name*="ProductSnippet"]',
            'div[data-auto="searchResultItem"]',
            'article[class*="snippet"]',
            'div[class*="Snippet"]',
            '[data-test="product-snippet"]',
        ],
    )

    SEL_NAME = [
        'h3[data-auto="snippet-title"]',
        '[data-auto="snippet-title"]',
        'h3',
        'span[class*="title"]',
        'a[class*="title"]',
        '[class*="Title"]',
    ]
    SEL_SELLER = [
        '[data-auto="shop-name"]',
        'span[class*="shopName"]',
        'a[class*="shopLink"]',
        '[class*="ShopName"]',
        '[data-test="shop-name"]',
        'a[class*="Shop"]',
    ]
    SEL_PRICE = [
        '[data-auto="price-value"]',
        'span[class*="priceValue"]',
        '[data-auto="price"] span',
        'span[class*="Price_price"]',
        '[class*="price__value"]',
        'span[class*="Price"]',
    ]
    SEL_OLD_PRC = [
        '[data-auto="price-old"]',
        'span[class*="oldPrice"]',
        'span[class*="OldPrice"]',
        'del[class*="price"]',
        '[class*="price__old"]',
    ]
    SEL_DISC = [
        'span[class*="discount"]',
        '[data-auto="discount-badge"]',
        'span[class*="Discount"]',
        '[class*="Badge"][class*="sale"]',
        '[class*="promo"]',
    ]
    SEL_RATING = [
        '[data-auto="rating"]',
        'span[class*="Rating"]',
        '[class*="rating__value"]',
        'span[aria-label*="Рейтинг"]',
    ]
    SEL_REVIEWS = [
        '[data-auto="reviews-count"]',
        'span[class*="reviewCount"]',
        'a[class*="reviews"]',
        '[class*="ReviewCount"]',
        'span[class*="review"]',
    ]
    SEL_LINK = [
        'a[data-auto="snippet-link"]',
        'a[href*="/product"]',
        'a[class*="title"]',
        'h3 a',
        'a[class*="Title"]',
    ]

    COOKIE_BUTTONS = [
        'button[data-auto="accept-cookies"]',
        'button[class*="acceptCookies"]',
        'button[id*="cookie"]',
    ]

    async def _pre_search(self, page: Page) -> None:
        # Принять куки, если появился баннер
        for sel in self.COOKIE_BUTTONS:
            try:
                loc = page.locator(sel).first
                if await loc.count() > 0 and await loc.is_visible():
                    await loc.click(timeout=1500)
                    await hdelay((0.4, 0.8))
                    break
            except Exception:
                continue

    async def _extract_product(self, card: Locator, position: int) -> Optional[CompetitorProduct]:
        name = await safe_text(card, *self.SEL_NAME)
        seller = await safe_text(card, *self.SEL_SELLER) or None

        price_raw = await safe_text(card, *self.SEL_PRICE)
        old_price_raw = await safe_text(card, *self.SEL_OLD_PRC)

        price = to_float(clean_price(price_raw))
        old_price = to_float(clean_price(old_price_raw))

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

        url = ""
        for sel in self.SEL_LINK:
            url = await safe_attr(card, "href", sel)
            if url:
                break
        if url and not url.startswith("http"):
            url = "https://market.yandex.ru" + url

        if not name or price is None:
            return None

        return CompetitorProduct(
            position=position,
            marketplace=self.name,
            name=name,
            seller=seller,
            price=price,
            old_price=old_price,
            discount_percent=discount_pct,
            rating=rating,
            reviews=reviews,
            url=url or None,
        )


async def parse_yandex_market(query: str) -> list[CompetitorProduct]:
    return await YandexMarketParser().parse(query)
