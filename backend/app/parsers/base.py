"""Базовый класс парсера: открытие браузера, общий workflow поиск → сбор карточек."""
from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Optional

from playwright.async_api import async_playwright, Browser, BrowserContext, Locator, Page

from ..config import settings
from ..models.schemas import CompetitorProduct
from .common import (
    DELAY_MEDIUM,
    DELAY_SHORT,
    STEALTH_SCRIPT,
    dismiss_popups,
    hdelay,
    htype,
    looks_like_antibot,
    random_user_agent,
    scroll_down,
    wait_for_any,
)


logger = logging.getLogger(__name__)


class AntibotBlocked(RuntimeError):
    """Маркетплейс показал антибот-страницу (капчу, блок по IP и т.п.)."""


@dataclass
class ParserSelectors:
    search: list[str]
    card: list[str]


class BaseMarketplaceParser:
    """Общий каркас парсера. Наследники реализуют _extract_product и задают селекторы."""

    name: str = ""
    url: str = ""
    # Если задан — парсер сразу идёт на URL поиска (через `.format(query=...)`)
    # вместо того чтобы искать input и печатать. Намного надёжнее.
    search_url_template: Optional[str] = None
    selectors: ParserSelectors
    max_products: int = settings.max_products
    page_timeout_ms: int = settings.page_timeout * 1000

    async def parse(self, query: str) -> list[CompetitorProduct]:
        async with async_playwright() as pw:
            browser: Browser = await pw.chromium.launch(
                headless=settings.headless,
                args=["--disable-blink-features=AutomationControlled", "--no-sandbox"],
            )
            try:
                context: BrowserContext = await browser.new_context(
                    user_agent=random_user_agent(),
                    viewport={"width": 1440, "height": 900},
                    locale="ru-RU",
                    timezone_id="Europe/Moscow",
                    # Реалистичные заголовки HTTP — ещё один слой маскировки
                    extra_http_headers={
                        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                        "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
                        "Accept-Encoding": "gzip, deflate, br",
                        "sec-ch-ua": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
                        "sec-ch-ua-mobile": "?0",
                        "sec-ch-ua-platform": '"macOS"',
                        "Sec-Fetch-Dest": "document",
                        "Sec-Fetch-Mode": "navigate",
                        "Sec-Fetch-Site": "none",
                        "Sec-Fetch-User": "?1",
                        "Upgrade-Insecure-Requests": "1",
                    },
                )
                await context.add_init_script(STEALTH_SCRIPT)

                page: Page = await context.new_page()
                page.set_default_timeout(self.page_timeout_ms)

                return await self._run(page, query)
            finally:
                await browser.close()

    async def _run(self, page: Page, query: str) -> list[CompetitorProduct]:
        if self.search_url_template:
            # Быстрый путь — прямо идём на страницу поиска.
            # Это обходит 90% проблем с оверлеями/баннерами/A-B-версиями главной.
            import urllib.parse
            target = self.search_url_template.format(query=urllib.parse.quote_plus(query))
            logger.info("Открываю страницу поиска: %s", target)
            await page.goto(target, wait_until="domcontentloaded")
            await self._pre_search(page)
            await dismiss_popups(page)
            try:
                await page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                pass
            await hdelay(DELAY_MEDIUM)
        else:
            logger.info("Открываю %s", self.url)
            await page.goto(self.url, wait_until="domcontentloaded")
            await hdelay(DELAY_MEDIUM)
            await self._pre_search(page)
            await dismiss_popups(page)
            await hdelay(DELAY_SHORT)

            # Случайный скролл — имитация (в try — не критично, если упадёт)
            try:
                await page.evaluate("window.scrollTo(0, Math.random()*250)")
                await hdelay(DELAY_SHORT)
                await page.evaluate("window.scrollTo(0, 0)")
            except Exception as exc:
                logger.debug("pre-search scroll imitation failed: %s", exc)
            await hdelay((0.3, 0.7))

            # Ищем поле поиска
            search_sel = await wait_for_any(page, self.selectors.search, self.page_timeout_ms)
            if not search_sel:
                await self._dump_debug(page, "no_search")
                raise RuntimeError(
                    f"Не найдена строка поиска {self.name}. "
                    f"Смотри backend/debug/ — там скриншот и HTML страницы."
                )

            search_box = page.locator(search_sel).first
            await search_box.click()
            await hdelay((0.3, 0.6))
            await search_box.fill("")
            logger.info("Ввожу запрос: %s", query)
            await htype(search_box, query)
            await hdelay((0.4, 0.9))
            await search_box.press("Enter")

            # После Enter маркетплейс делает полный переход страницы —
            # ждём, пока DOM стабилизируется, прежде чем что-то трогать.
            try:
                await page.wait_for_load_state("domcontentloaded", timeout=self.page_timeout_ms)
            except Exception as exc:
                logger.debug("wait_for_load_state domcontentloaded: %s", exc)
            try:
                await page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                pass  # networkidle может не наступить на SPA — это нормально

        # Проверяем, не антибот ли нас встретил
        try:
            html_snippet = await page.content()
            if looks_like_antibot(html_snippet):
                await self._dump_debug(page, "antibot")
                logger.warning("%s показал антибот-страницу", self.name)
                raise AntibotBlocked(
                    f"{self.name} временно заблокировал парсинг "
                    f"(антибот-защита). Повторите через 5–10 минут."
                )
        except AntibotBlocked:
            raise
        except Exception as exc:
            logger.debug("antibot check failed: %s", exc)

        # Ждём карточки
        logger.info("Жду загрузки результатов…")
        found_card_sel = await wait_for_any(page, self.selectors.card, self.page_timeout_ms)
        if not found_card_sel:
            # Повторная проверка — возможно антибот сработал пока мы ждали
            try:
                html_snippet = await page.content()
                if looks_like_antibot(html_snippet):
                    await self._dump_debug(page, "antibot")
                    raise AntibotBlocked(
                        f"{self.name} временно заблокировал парсинг "
                        f"(антибот-защита). Повторите через 5–10 минут."
                    )
            except AntibotBlocked:
                raise
            except Exception:
                pass
            await self._dump_debug(page, "no_cards")
            raise RuntimeError(
                f"Карточки {self.name} не загрузились. "
                f"Смотри backend/debug/ — там скриншот и HTML страницы."
            )

        await hdelay(DELAY_MEDIUM)
        # Скролл оборачиваем в защиту — если страница всё ещё переходит, просто пропустим
        try:
            await scroll_down(page)
        except Exception as exc:
            logger.debug("scroll_down failed (возможно страница ещё грузится): %s", exc)

        cards = page.locator(found_card_sel)
        count = await cards.count()
        logger.info("Карточек найдено: %d", count)

        results: list[CompetitorProduct] = []
        for idx in range(count):
            if len(results) >= self.max_products:
                break
            try:
                card = cards.nth(idx)
                product = await self._extract_product(card, position=len(results) + 1)
                if product and product.name:
                    results.append(product)
                await hdelay((0.05, 0.15))
            except Exception as exc:
                logger.debug("Пропуск карточки %d: %s", idx, exc)
                continue

        return results

    # ---- Хуки, которые наследники могут переопределить ----

    async def _pre_search(self, page: Page) -> None:
        """Дополнительные действия перед поиском (например, принять куки)."""
        pass

    async def _extract_product(self, card: Locator, position: int) -> Optional[CompetitorProduct]:
        raise NotImplementedError

    async def _dump_debug(self, page: Page, tag: str) -> None:
        """При ошибке сохраняет скриншот и HTML в backend/debug/, чтобы посмотреть что видел браузер."""
        try:
            debug_dir = Path(__file__).resolve().parent.parent.parent / "debug"
            debug_dir.mkdir(exist_ok=True)
            ts = datetime.now().strftime("%Y%m%d_%H%M%S")
            safe_name = self.name.replace(" ", "_").replace("/", "_")
            prefix = debug_dir / f"{ts}_{safe_name}_{tag}"
            await page.screenshot(path=str(prefix) + ".png", full_page=True)
            html = await page.content()
            (Path(str(prefix) + ".html")).write_text(html, encoding="utf-8")
            logger.warning("Debug dump saved: %s.png / .html", prefix)
        except Exception as exc:
            logger.warning("Не удалось сохранить debug: %s", exc)
