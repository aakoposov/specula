"""
Генератор демо-данных для фолбэка, когда маркетплейс заблокировал парсинг.

Используется в защите диплома как «подстраховка»: если WB или Я.Маркет
показали антибот-страницу (капчу, блок по IP), платформа продолжает
работать на сгенерированных реалистичных данных, с пометкой «demo».

Данные генерируются детерминированно от хэша запроса — один и тот же
товар даёт стабильный набор из 40 конкурентов.
"""
from __future__ import annotations

import hashlib
import random
from typing import List

from ..models.schemas import CompetitorProduct


_SELLERS = [
    "TopBrand Official", "Маркет Плюс", "Элит Стор", "МегаШоп", "ФастТрейд",
    "Апекс", "ПроДисконт", "Оптовик", "СеллерХаус", "ModaStyle",
    "СмартКупи", "Выгодно.ру", "ТоргМаркет", "БестПрайс", "СтокЦентр",
    "Лидер", "Галерея Цен", "МаркетЛайн", "ПремиумТрейд", "Эконом-Хаус",
]


def _stable_seed(query: str, marketplace: str) -> int:
    """Детерминированный seed от запроса — одинаковые данные для одинаковых запросов."""
    h = hashlib.md5(f"{query}|{marketplace}".encode("utf-8")).hexdigest()
    return int(h[:8], 16)


def _pick_base_price(query: str) -> float:
    """Пытаемся угадать порядок цен по ключевым словам запроса."""
    q = query.lower()
    if any(w in q for w in ("iphone", "macbook", "ноутбук", "телевизор", "смартфон", "playstation", "xbox")):
        return 55000
    if any(w in q for w in ("кроссовки", "куртка", "пальто", "сумка", "часы", "фен")):
        return 4500
    if any(w in q for w in ("кофе", "чай", "книга", "игрушк", "подушк", "кружк")):
        return 1200
    if any(w in q for w in ("носки", "футболк", "шапка", "трусы", "салфетк")):
        return 500
    # Дефолт — средняя категория
    return 2500


def generate_demo_products(
    query: str,
    marketplace: str,
    count: int = 40,
) -> List[CompetitorProduct]:
    """Возвращает `count` реалистичных конкурентов для демонстрации."""
    rng = random.Random(_stable_seed(query, marketplace))
    base_price = _pick_base_price(query)
    marketplace_name = "Wildberries" if marketplace == "wildberries" else "Яндекс Маркет"

    # Подписи для имён — «брендируем» запрос разными способами
    size_suffixes = ["", " M", " L", " XL", " универсальный размер", " (premium)", " new", " 2025"]
    color_prefixes = ["", "Чёрный ", "Синий ", "Белый ", "Серый ", "Комплект ", "Набор ", "Оригинал "]

    products: List[CompetitorProduct] = []
    for i in range(count):
        # Цена — логнормальное распределение вокруг base_price
        factor = max(0.55, min(2.2, rng.gauss(1.0, 0.32)))
        price = round(base_price * factor, 0)

        has_discount = rng.random() < 0.55
        if has_discount:
            disc = round(rng.uniform(5, 35), 1)
            old_price = round(price / (1 - disc / 100), 0)
        else:
            disc = None
            old_price = None

        rating = round(rng.uniform(3.8, 5.0), 1)
        reviews = int(rng.lognormvariate(5.0, 1.2))

        cap_query = query[:1].upper() + query[1:] if query else query
        name = f"{rng.choice(color_prefixes)}{cap_query}{rng.choice(size_suffixes)}"

        products.append(
            CompetitorProduct(
                position=i + 1,
                marketplace=marketplace_name,
                name=name.strip(),
                seller=rng.choice(_SELLERS),
                price=float(price),
                old_price=float(old_price) if old_price else None,
                discount_percent=disc,
                rating=rating,
                reviews=reviews,
                url=None,
            )
        )

    # Сортируем по «релевантности» — просто перемешиваем, чтобы не было монотонно
    rng.shuffle(products)
    for i, p in enumerate(products):
        p.position = i + 1

    return products
