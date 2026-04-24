"""
Юнит-тесты на Pydantic-схемы (app/models/schemas.py).

Проверяем:
  * CompetitorProduct создаётся по минимальному набору полей;
  * CompetitorsRequest падает на пустом query (min_length=1) и на чужом marketplace;
  * RegisterRequest требует min_length email и password;
  * UnitEconomics отдаёт значения по умолчанию для необязательных полей.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.models.schemas import (
    CompetitorProduct,
    CompetitorsRequest,
    RegisterRequest,
    UnitEconomics,
)


class TestCompetitorProduct:
    def test_minimal_construction(self):
        p = CompetitorProduct(
            position=1,
            marketplace="Wildberries",
            name="Товар",
            price=1500.0,
        )
        assert p.position == 1
        assert p.price == 1500.0
        assert p.seller is None
        assert p.old_price is None
        assert p.rating is None
        assert p.reviews is None

    def test_full_construction(self):
        p = CompetitorProduct(
            position=2,
            marketplace="Yandex.Market",
            name="iPhone 14",
            seller="Apple Store",
            price=80000,
            old_price=95000,
            discount_percent=15.8,
            rating=4.9,
            reviews=1234,
            url="https://market.yandex.ru/product/1",
        )
        assert p.rating == 4.9
        assert p.reviews == 1234


class TestCompetitorsRequest:
    def test_valid_request(self):
        r = CompetitorsRequest(query="iPhone", marketplace="wildberries")
        assert r.marketplace == "wildberries"

    def test_empty_query_rejected(self):
        with pytest.raises(ValidationError):
            CompetitorsRequest(query="", marketplace="wildberries")

    def test_unknown_marketplace_rejected(self):
        with pytest.raises(ValidationError):
            CompetitorsRequest(query="iPhone", marketplace="ozon")

    def test_too_long_query_rejected(self):
        # max_length=200
        with pytest.raises(ValidationError):
            CompetitorsRequest(query="x" * 201, marketplace="wildberries")


class TestRegisterRequest:
    def test_valid(self):
        r = RegisterRequest(email="user@example.com", password="secret123")
        assert r.email == "user@example.com"

    def test_short_password_rejected(self):
        with pytest.raises(ValidationError):
            RegisterRequest(email="user@example.com", password="123")

    def test_short_email_rejected(self):
        with pytest.raises(ValidationError):
            # email "ab" короче min_length=3
            RegisterRequest(email="ab", password="secret123")


class TestUnitEconomicsDefaults:
    def test_default_scheme_fbo(self):
        econ = UnitEconomics()
        assert econ.scheme == "FBO"
        assert econ.tax_system == "УСН 1%"
        assert econ.cost_self_cost == 0
        assert econ.discount_percent == 0

    def test_override(self):
        econ = UnitEconomics(cost_self_cost=500, scheme="DBS", tax_system="ОСНО 20%")
        assert econ.cost_self_cost == 500
        assert econ.scheme == "DBS"
        assert econ.tax_system == "ОСНО 20%"
