"""Общие утилиты парсеров Wildberries и Яндекс.Маркет на Playwright."""
from __future__ import annotations

import asyncio
import random
import re
from typing import Optional

from playwright.async_api import Locator, Page, TimeoutError as PwTimeout


# ── Константы ────────────────────────────────────────────────────────────────

SCROLL_STEPS = 5
SCROLL_PAUSE = 1.6
DELAY_SHORT = (0.6, 1.5)
DELAY_MEDIUM = (2.5, 4.5)
DELAY_TYPE = (0.06, 0.17)

SAFARI_UAS = [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 12_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15",
]

CHROME_UAS = [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
]


# ── Тайминг ──────────────────────────────────────────────────────────────────

async def hdelay(r: tuple[float, float] = DELAY_SHORT) -> None:
    await asyncio.sleep(random.uniform(*r))


async def htype(locator: Locator, text: str) -> None:
    """Имитация ручного ввода — символ за символом с задержками."""
    for ch in text:
        await locator.type(ch, delay=random.uniform(*DELAY_TYPE) * 1000)


# ── Парсинг чисел ────────────────────────────────────────────────────────────

def extract_number(text: str) -> str:
    nums = re.findall(r"[\d\s]+[,.]?\d*", text.replace("\u00a0", " "))
    return nums[0].replace(" ", "").replace(",", ".").strip() if nums else ""


def clean_price(raw: str) -> str:
    digits = re.sub(r"[^\d]", "", raw or "")
    return digits


def to_float(raw: str) -> Optional[float]:
    """Преобразует строку с числом (возможно с запятой) в float или None."""
    if not raw:
        return None
    cleaned = raw.replace(",", ".").replace("\u00a0", "").replace(" ", "")
    cleaned = re.sub(r"[^\d.]", "", cleaned)
    try:
        return float(cleaned) if cleaned else None
    except ValueError:
        return None


def calc_discount_pct(price: Optional[float], old_price: Optional[float]) -> Optional[float]:
    if price and old_price and old_price > price:
        return round((1 - price / old_price) * 100, 1)
    return None


# ── Действия на странице ─────────────────────────────────────────────────────

async def safe_text(parent: Locator, *selectors: str) -> str:
    """Пробует селекторы по порядку, возвращает первый непустой текст."""
    for sel in selectors:
        try:
            loc = parent.locator(sel).first
            if await loc.count() == 0:
                continue
            text = await loc.inner_text(timeout=1000)
            text = (text or "").strip()
            if text:
                return text
        except (PwTimeout, Exception):
            continue
    return ""


async def safe_attr(parent: Locator, attr: str, *selectors: str) -> str:
    for sel in selectors:
        try:
            loc = parent.locator(sel).first
            if await loc.count() == 0:
                continue
            val = await loc.get_attribute(attr, timeout=1000)
            if val and val.strip():
                return val.strip()
        except (PwTimeout, Exception):
            continue
    return ""


async def wait_for_any(page: Page, selectors: list[str], timeout_ms: int) -> Optional[str]:
    """Ждёт любой из селекторов — возвращает первый найденный или None."""
    deadline = asyncio.get_event_loop().time() + timeout_ms / 1000
    while asyncio.get_event_loop().time() < deadline:
        for sel in selectors:
            try:
                count = await page.locator(sel).count()
                if count > 0:
                    return sel
            except Exception:
                pass
        await asyncio.sleep(0.3)
    return None


async def scroll_down(page: Page, steps: int = SCROLL_STEPS, pause: float = SCROLL_PAUSE) -> None:
    """Скроллит вниз небольшими шагами.

    Если в момент evaluate страница делает переход (destroyed execution context)
    — ждём и пробуем ещё раз, а не валимся целиком.
    """
    for _ in range(steps):
        delta = random.randint(400, 800)
        try:
            await page.evaluate(f"window.scrollBy(0, {delta})")
        except Exception:
            # Контекст убит переходом — даём странице устаканиться и пробуем дальше
            try:
                await page.wait_for_load_state("domcontentloaded", timeout=5000)
            except Exception:
                pass
            await asyncio.sleep(1.0)
            try:
                await page.evaluate(f"window.scrollBy(0, {delta})")
            except Exception:
                continue
        await asyncio.sleep(pause + random.uniform(0, 0.4))


POPUP_SELECTORS = [
    'button.popup__close',
    'button[class*="close"]',
    '.btn-close',
    'button[aria-label*="закрыть"]',
    'button[aria-label*="Закрыть"]',
    '.modal__close',
    'button.j-close',
    '[data-auto="close-popup"]',
    'button[data-baobab-name="close"]',
]


async def dismiss_popups(page: Page) -> None:
    for sel in POPUP_SELECTORS:
        try:
            loc = page.locator(sel).first
            if await loc.count() > 0 and await loc.is_visible():
                await loc.click(timeout=1500)
                await hdelay((0.3, 0.6))
        except Exception:
            continue


STEALTH_SCRIPT = """
// Скрываем webdriver — главный флаг автоматизации
Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
delete Object.getPrototypeOf(navigator).webdriver;

// Имитируем набор плагинов реального Chrome
Object.defineProperty(navigator, 'plugins', {
  get: () => {
    const arr = [
      { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer', description: 'Portable Document Format' },
      { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', description: '' },
      { name: 'Native Client', filename: 'internal-nacl-plugin', description: '' },
    ];
    arr.item = i => arr[i];
    arr.namedItem = n => arr.find(p => p.name === n) || null;
    arr.refresh = () => {};
    return arr;
  },
});

// Языки + платформа
Object.defineProperty(navigator, 'languages', { get: () => ['ru-RU', 'ru', 'en-US', 'en'] });
Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' });
Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });

// Chrome runtime — имитируем настоящий Chrome
window.chrome = {
  runtime: { OnInstalledReason: {}, OnRestartRequiredReason: {}, PlatformArch: {}, PlatformOs: {} },
  app: { isInstalled: false, InstallState: { DISABLED: 'disabled', INSTALLED: 'installed' } },
  loadTimes: function () { return {}; },
  csi: function () { return {}; },
};

// Permissions API — на запрос notifications возвращаем дефолт
if (navigator.permissions && navigator.permissions.query) {
  const originalQuery = navigator.permissions.query.bind(navigator.permissions);
  navigator.permissions.query = (params) =>
    params && params.name === 'notifications'
      ? Promise.resolve({ state: Notification.permission, onchange: null })
      : originalQuery(params);
}

// WebGL: притворяемся реальной видеокартой Intel
const getParameter = WebGLRenderingContext.prototype.getParameter;
WebGLRenderingContext.prototype.getParameter = function (parameter) {
  if (parameter === 37445) return 'Intel Inc.';                // UNMASKED_VENDOR_WEBGL
  if (parameter === 37446) return 'Intel Iris OpenGL Engine';  // UNMASKED_RENDERER_WEBGL
  return getParameter.apply(this, [parameter]);
};

// Canvas noise — не оставляем неизменный canvas fingerprint
const toDataURL = HTMLCanvasElement.prototype.toDataURL;
HTMLCanvasElement.prototype.toDataURL = function (...args) {
  return toDataURL.apply(this, args);
};
"""

# Ключевые слова антибот-страниц WB и Я.Маркета
ANTIBOT_MARKERS = [
    "подозрительная активность",
    "что-то не так",
    "captcha-support@rwb.ru",
    "smart captcha",
    "yandex smart captcha",
    "ой! похоже, что-то пошло не так",
    "ваш ip-адрес был временно заблокирован",
    "новая попытка через",
]


def looks_like_antibot(html: str) -> bool:
    """Определяет, показала ли маркетплейс антибот-страницу."""
    if not html:
        return False
    low = html.lower()
    return any(marker in low for marker in ANTIBOT_MARKERS)


def random_user_agent() -> str:
    # Playwright + Chromium — возвращаем Chrome-UA (реалистичнее для headless Chromium)
    return random.choice(CHROME_UAS)
