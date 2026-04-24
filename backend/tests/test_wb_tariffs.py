"""
Юнит-тесты на справочник тарифов Wildberries (app/data/wb_tariffs.py).

Проверяем, что:
  * известные категории возвращают точную ставку комиссии;
  * незнакомые категории падают на DEFAULT_COMMISSION;
  * надбавка за схему работы (FBS/DBS/Экспресс) корректно добавляется;
  * коэффициент склада для Коледино = 1.0, для удалённых складов > 1;
  * объём в литрах считается из сантиметров и возвращает 1.0 при отсутствии габаритов;
  * логистика FBO растёт при увеличении объёма и при переходе на более дорогой склад;
  * хранение FBO пропорционально объёму и количеству дней.
"""
from __future__ import annotations

import pytest

from app.data import wb_tariffs as wb


class TestCommissionFor:
    def test_known_category_fbo(self):
        # "Бытовая техника" = 15%, FBO без надбавки
        assert wb.commission_for("Бытовая техника", "FBO") == 15.0

    def test_unknown_category_falls_back_to_default(self):
        # Незнакомая категория → DEFAULT_COMMISSION = 19%
        assert wb.commission_for("Несуществующая категория", "FBO") == wb.DEFAULT_COMMISSION

    def test_none_category_falls_back_to_default(self):
        assert wb.commission_for(None, "FBO") == wb.DEFAULT_COMMISSION

    def test_scheme_addon_applied(self):
        # FBS = +2% к базовой
        base = wb.commission_for("Бытовая техника", "FBO")
        fbs = wb.commission_for("Бытовая техника", "FBS")
        assert fbs == pytest.approx(base + wb.SCHEME_COMMISSION_ADDON["FBS"])

    def test_dbs_scheme_has_highest_addon(self):
        # DBS должен быть дороже FBS (по справочнику тарифов)
        fbs = wb.commission_for("Игрушки", "FBS")
        dbs = wb.commission_for("Игрушки", "DBS")
        assert dbs > fbs


class TestWarehouseMultiplier:
    def test_kolidino_is_base(self):
        assert wb.warehouse_multiplier_for("Коледино") == 1.0

    def test_remote_warehouse_is_higher(self):
        # Хабаровск удалённый, коэффициент 1.30
        assert wb.warehouse_multiplier_for("Хабаровск") == 1.30

    def test_none_warehouse_returns_one(self):
        # Если склад не указан — считаем коэффициент 1.0 (без удорожания)
        assert wb.warehouse_multiplier_for(None) == 1.0

    def test_unknown_warehouse_falls_back(self):
        assert wb.warehouse_multiplier_for("Не существует") == wb.DEFAULT_WAREHOUSE_MULT


class TestTaxRate:
    def test_known_systems(self):
        assert wb.tax_rate_for("УСН 6%") == 6.0
        assert wb.tax_rate_for("ОСНО 20%") == 20.0
        assert wb.tax_rate_for("УСН 1%") == 1.0

    def test_unknown_system_returns_default(self):
        assert wb.tax_rate_for("Марсианская система") == wb.DEFAULT_TAX_RATE


class TestVolumeLiters:
    def test_volume_from_dimensions(self):
        # 10×10×10 см = 1000 см³ = 1 литр
        assert wb.volume_liters(10, 10, 10) == 1.0

    def test_volume_larger(self):
        # 20×15×10 см = 3000 см³ = 3 литра
        assert wb.volume_liters(20, 15, 10) == pytest.approx(3.0)

    def test_missing_dimensions_default_one(self):
        # Если какой-то габарит не указан — возвращаем 1 литр по умолчанию
        assert wb.volume_liters(None, 10, 10) == 1.0
        assert wb.volume_liters(10, None, 10) == 1.0
        assert wb.volume_liters(0, 10, 10) == 1.0


class TestLogisticsCostFbo:
    def test_base_on_kolidino_small_item(self):
        # 1 литр на Коледино = базовый тариф 44 ₽, без надбавок
        assert wb.logistics_cost_fbo(1.0, "Коледино") == pytest.approx(44.0)

    def test_large_volume_adds_per_extra_liter(self):
        # 3 литра = 44 + 2*9.5 = 63 ₽ на Коледино
        assert wb.logistics_cost_fbo(3.0, "Коледино") == pytest.approx(63.0)

    def test_remote_warehouse_scales_by_multiplier(self):
        # Хабаровск = 1.30 × base
        base = wb.logistics_cost_fbo(1.0, "Коледино")
        remote = wb.logistics_cost_fbo(1.0, "Хабаровск")
        assert remote == pytest.approx(round(base * 1.30, 2))


class TestStorageCostFbo:
    def test_storage_scales_with_volume(self):
        # 1 литр × 0.15 ₽/л/сутки × 30 дней = 4.5 ₽
        assert wb.storage_cost_fbo(1.0) == pytest.approx(4.5)

    def test_storage_scales_with_days(self):
        # За 60 дней — вдвое дороже, чем за 30
        s30 = wb.storage_cost_fbo(2.0, days=30)
        s60 = wb.storage_cost_fbo(2.0, days=60)
        assert s60 == pytest.approx(s30 * 2)
