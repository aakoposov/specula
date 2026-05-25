"""
Юнит-тесты сервиса алертов
"""
from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.services import alerts_service, email_service


@pytest.fixture(autouse=True)
def _isolated_files(tmp_path: Path, monkeypatch):
    """Перенаправляем все файлы сервиса в tmp_path."""
    monkeypatch.setattr(alerts_service, "_ALERTS_FILE", tmp_path / "alerts.json")
    monkeypatch.setattr(alerts_service, "_RULES_FILE", tmp_path / "alert_rules.json")
    monkeypatch.setattr(alerts_service, "_SNAPSHOTS_FILE", tmp_path / "snap.json")
    monkeypatch.setattr(email_service.settings, "email_mode", "console")


class TestFireEvent:
    def test_creates_alert_in_feed(self):
        alert = alerts_service.fire_event(
            "user@example.com",
            type="price_drop",
            title="Цены упали",
            body="Медиана упала на 7%",
            product_id="p1",
            product_name="Игрушка",
        )
        assert alert is not None
        assert alert["type"] == "price_drop"
        assert alert["is_read"] is False
        assert alert["product_id"] == "p1"

        feed = alerts_service.list_alerts("user@example.com")
        assert len(feed) == 1
        assert feed[0]["id"] == alert["id"]

    def test_disabled_type_returns_none(self):
        alerts_service.update_rules(
            "user@example.com", {"enabled_types": ["price_rise"]},
        )
        # price_drop теперь не в списке разрешённых типов
        result = alerts_service.fire_event(
            "user@example.com",
            type="price_drop", title="x", body="y",
        )
        assert result is None
        assert alerts_service.list_alerts("user@example.com") == []

    def test_email_disabled_still_creates_in_app(self):
        alerts_service.update_rules("user@example.com", {"email_enabled": False})
        alert = alerts_service.fire_event(
            "user@example.com",
            type="price_drop", title="x", body="y",
        )
        assert alert is not None
        assert alert["email_sent"] is False


class TestCooldown:
    def test_cooldown_suppresses_duplicate(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 60})
        first = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="A", body="A", product_id="p1",
        )
        second = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="B", body="B", product_id="p1",
        )
        assert first is not None
        assert second is None
        assert len(alerts_service.list_alerts("u@e.com")) == 1

    def test_cooldown_does_not_block_different_product(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 60})
        alerts_service.fire_event(
            "u@e.com", type="price_drop", title="A", body="A", product_id="p1",
        )
        second = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="B", body="B", product_id="p2",
        )
        assert second is not None
        assert len(alerts_service.list_alerts("u@e.com")) == 2

    def test_cooldown_does_not_block_different_type(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 60})
        alerts_service.fire_event(
            "u@e.com", type="price_drop", title="A", body="A", product_id="p1",
        )
        second = alerts_service.fire_event(
            "u@e.com", type="price_rise", title="B", body="B", product_id="p1",
        )
        assert second is not None
        assert len(alerts_service.list_alerts("u@e.com")) == 2

    def test_force_bypasses_cooldown(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 60})
        alerts_service.fire_event(
            "u@e.com", type="price_drop", title="A", body="A", product_id="p1",
        )
        second = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="B", body="B", product_id="p1",
            force=True,
        )
        assert second is not None

    def test_zero_cooldown_allows_duplicates(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 0})
        a1 = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="A", body="A", product_id="p1",
        )
        a2 = alerts_service.fire_event(
            "u@e.com", type="price_drop", title="B", body="B", product_id="p1",
        )
        assert a1 is not None and a2 is not None

class TestReadAndDelete:
    def test_mark_read(self):
        a = alerts_service.fire_event("u@e.com", type="price_drop", title="x", body="y")
        assert alerts_service.count_unread("u@e.com") == 1
        ok = alerts_service.mark_read("u@e.com", a["id"])
        assert ok is True
        assert alerts_service.count_unread("u@e.com") == 0

    def test_mark_read_unknown_id(self):
        ok = alerts_service.mark_read("u@e.com", "no-such-id")
        assert ok is False

    def test_mark_all_read_returns_count(self):
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 0})
        alerts_service.fire_event("u@e.com", type="price_drop", title="x", body="y")
        alerts_service.fire_event("u@e.com", type="price_rise", title="x", body="y")
        changed = alerts_service.mark_all_read("u@e.com")
        assert changed == 2
        assert alerts_service.count_unread("u@e.com") == 0
        # Повторный вызов ничего не меняет
        assert alerts_service.mark_all_read("u@e.com") == 0

    def test_delete_alert(self):
        a = alerts_service.fire_event("u@e.com", type="price_drop", title="x", body="y")
        assert alerts_service.delete_alert("u@e.com", a["id"]) is True
        assert alerts_service.list_alerts("u@e.com") == []
        # Повторно — False
        assert alerts_service.delete_alert("u@e.com", a["id"]) is False


class TestRules:
    def test_default_rules(self):
        rules = alerts_service.get_rules("new@user.com")
        assert rules["email_enabled"] is True
        assert rules["in_app_enabled"] is True
        assert "price_drop" in rules["enabled_types"]
        assert 0 < rules["price_change_pct"] < 100

    def test_update_rules_persists(self):
        alerts_service.update_rules("u@e.com", {"email_enabled": False,
                                                "price_change_pct": 10.0})
        rules = alerts_service.get_rules("u@e.com")
        assert rules["email_enabled"] is False
        assert rules["price_change_pct"] == 10.0
        # Остальные поля остаются дефолтными
        assert rules["in_app_enabled"] is True


# =============================================================================
# FIFO-вытеснение
# =============================================================================
class TestFifoLimit:
    def test_feed_capped_at_limit(self, monkeypatch):
        monkeypatch.setattr(alerts_service, "ALERTS_PER_USER_LIMIT", 3)
        alerts_service.update_rules("u@e.com", {"cooldown_minutes": 0})
        for i in range(5):
            alerts_service.fire_event(
                "u@e.com", type="price_drop", title=f"#{i}", body="x",
            )
        feed = alerts_service.list_alerts("u@e.com", limit=100)
        assert len(feed) == 3
        # Новые — сверху, старые — вытеснены
        titles = [a["title"] for a in feed]
        assert titles == ["#4", "#3", "#2"]



class TestSnapshots:
    def test_save_and_get(self):
        alerts_service.save_snapshot("u@e.com", "p1", {"median": 1000.0})
        snap = alerts_service.get_snapshot("u@e.com", "p1")
        assert snap is not None
        assert snap["median"] == 1000.0
        assert "taken_at" in snap

    def test_delete(self):
        alerts_service.save_snapshot("u@e.com", "p1", {"median": 1000.0})
        alerts_service.delete_snapshot("u@e.com", "p1")
        assert alerts_service.get_snapshot("u@e.com", "p1") is None

    def test_isolation_between_users(self):
        alerts_service.save_snapshot("a@e.com", "p1", {"median": 100.0})
        alerts_service.save_snapshot("b@e.com", "p1", {"median": 200.0})
        assert alerts_service.get_snapshot("a@e.com", "p1")["median"] == 100.0
        assert alerts_service.get_snapshot("b@e.com", "p1")["median"] == 200.0
