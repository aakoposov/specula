"""
Юнит-тесты фонового монитора
"""
from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import List

import pytest

from app.models.schemas import CompetitorProduct
from app.services import alerts_service, email_service, monitor


@pytest.fixture(autouse=True)
def _isolated_files(tmp_path: Path, monkeypatch):
    monkeypatch.setattr(alerts_service, "_ALERTS_FILE", tmp_path / "alerts.json")
    monkeypatch.setattr(alerts_service, "_RULES_FILE", tmp_path / "alert_rules.json")
    monkeypatch.setattr(alerts_service, "_SNAPSHOTS_FILE", tmp_path / "snap.json")
    monkeypatch.setattr(monitor, "_USERS_FILE", tmp_path / "users.json")
    monkeypatch.setattr(monitor, "_PRODUCTS_FILE", tmp_path / "products.json")
    monkeypatch.setattr(email_service.settings, "email_mode", "console")
    # cooldown 0 чтобы тесты не зависели от часов
    alerts_service.update_rules("u@e.com", {"cooldown_minutes": 0})


def _seed_user_with_product(tmp_path: Path, *, our_price: float = 0.0):
    (tmp_path / "users.json").write_text(
        json.dumps({"u@e.com": {"email": "u@e.com"}}, ensure_ascii=False),
        encoding="utf-8",
    )
    (tmp_path / "products.json").write_text(
        json.dumps(
            {"u@e.com": [{
                "id": "p1", "name": "Кружка", "marketplace": "wildberries",
                "price_per_unit": our_price,
            }]},
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )


def _competitors(prices: List[float]) -> List[CompetitorProduct]:
    return [
        CompetitorProduct(
            position=i + 1, marketplace="wildberries",
            name=f"товар-{i}", price=p,
        )
        for i, p in enumerate(prices)
    ]


class TestRunOnce:
    def test_no_users_no_op(self):
        stats = asyncio.run(monitor.run_once())
        assert stats == {"users": 0, "products": 0, "alerts_fired": 0, "errors": 0}

    def test_first_run_just_records_snapshot(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path)
        prices = [1000.0] * 10
        monkeypatch.setattr(
            monitor, "_fetch_competitors",
            lambda product: _async_return(_competitors(prices)),
        )
        stats = asyncio.run(monitor.run_once())
        assert stats["users"] == 1
        assert stats["products"] == 1
        assert stats["errors"] == 0
        snap = alerts_service.get_snapshot("u@e.com", "p1")
        assert snap is not None
        assert snap["median"] == 1000.0

class TestPriceDelta:
    def test_price_drop_fires(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path)
        prices_before = [1000.0] * 10
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_before)))
        asyncio.run(monitor.run_once())
        assert alerts_service.count_unread("u@e.com") == 0

        prices_after = [850.0] * 10
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_after)))
        asyncio.run(monitor.run_once())

        feed = alerts_service.list_alerts("u@e.com")
        types = [a["type"] for a in feed]
        assert "price_drop" in types

    def test_price_rise_fires(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path)
        prices_before = [1000.0] * 10
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_before)))
        asyncio.run(monitor.run_once())

        prices_after = [1300.0] * 10  # +30%
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_after)))
        asyncio.run(monitor.run_once())

        feed = alerts_service.list_alerts("u@e.com")
        assert any(a["type"] == "price_rise" for a in feed)

    def test_small_change_does_not_fire(self, tmp_path, monkeypatch):
        alerts_service.update_rules("u@e.com", {"price_change_pct": 5.0,
                                                "cooldown_minutes": 0})
        _seed_user_with_product(tmp_path)
        prices_before = [1000.0] * 10
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_before)))
        asyncio.run(monitor.run_once())

        prices_after = [1020.0] * 10  # +2% — ниже порога
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices_after)))
        asyncio.run(monitor.run_once())

        feed = alerts_service.list_alerts("u@e.com")
        types = [a["type"] for a in feed]
        assert "price_drop" not in types and "price_rise" not in types

class TestPricePosition:
    def test_our_below_q1(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path, our_price=700.0)
        prices = [800.0, 900.0, 1000.0, 1100.0, 1200.0, 1300.0,
                  1500.0, 1600.0, 1800.0, 2000.0]
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices)))
        asyncio.run(monitor.run_once())
        feed = alerts_service.list_alerts("u@e.com")
        assert any(a["type"] == "our_below_q1" for a in feed)

    def test_our_above_q3(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path, our_price=2500.0)
        prices = [800.0, 900.0, 1000.0, 1100.0, 1200.0, 1300.0,
                  1500.0, 1600.0, 1800.0, 2000.0]
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices)))
        asyncio.run(monitor.run_once())
        feed = alerts_service.list_alerts("u@e.com")
        assert any(a["type"] == "our_above_q3" for a in feed)

    def test_our_in_range_no_alert(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path, our_price=1300.0)
        prices = [800.0, 900.0, 1000.0, 1100.0, 1200.0, 1300.0,
                  1500.0, 1600.0, 1800.0, 2000.0]
        monkeypatch.setattr(monitor, "_fetch_competitors",
                            lambda product: _async_return(_competitors(prices)))
        asyncio.run(monitor.run_once())
        feed = alerts_service.list_alerts("u@e.com")
        types = [a["type"] for a in feed]
        assert "our_below_q1" not in types
        assert "our_above_q3" not in types

class TestErrorHandling:
    def test_fetcher_raise_is_captured(self, tmp_path, monkeypatch):
        _seed_user_with_product(tmp_path)

        async def _explode(_product):
            raise RuntimeError("сеть упала")

        monkeypatch.setattr(monitor, "_fetch_competitors", _explode)
        stats = asyncio.run(monitor.run_once())
        assert stats["errors"] == 1
        # Ошибка превратилась в алерт monitor_error
        feed = alerts_service.list_alerts("u@e.com")
        assert any(a["type"] == "monitor_error" for a in feed)


async def _async_return(value):
    return value
