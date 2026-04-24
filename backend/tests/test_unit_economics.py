"""
Юнит-тесты на калькулятор юнит-экономики (app/services/unit_economics.py).

Проверяем, что:
  * все статьи расходов рассчитываются для осмысленного сценария;
  * итоговая финальная цена корректно учитывает скидку и СПП;
  * смена схемы работы меняет структуру логистики (FBO ≠ FBS/DBS);
  * margin_percent = profit_after_tax / price_final × 100;
  * при цене = break_even_price прибыль после налога ≈ 0;
  * нулевая цена не падает и даёт нулевой margin.
"""
from __future__ import annotations

import pytest

from app.models.schemas import UnitEconomics
from app.services.unit_economics import compute_breakdown


def _base_econ(**overrides) -> UnitEconomics:
    """Фабрика типичных входных данных селлера."""
    data = dict(
        cost_self_cost=800,
        price_per_unit=2000,
        discount_percent=10,
        spp_percent=5,
        warehouse="Коледино",
        width=15,
        height=8,
        length=20,
        ad_cost=50,
        additional_cost=30,
        tax_system="УСН 6%",
        scheme="FBO",
    )
    data.update(overrides)
    return UnitEconomics(**data)


class TestCompute:
    def test_discount_and_spp_applied_to_price_final(self):
        econ = _base_econ(discount_percent=10, spp_percent=5)
        b = compute_breakdown(2000, econ, category="Бытовая техника")
        expected_final = 2000 * 0.9 * 0.95  # = 1710
        assert b.price_final == pytest.approx(expected_final, rel=1e-6)

    def test_positive_profit_for_reasonable_price(self):
        # При цене 2000 ₽ и себестоимости 800 ₽ у нас должен оставаться плюс
        econ = _base_econ()
        b = compute_breakdown(2000, econ, category="Бытовая техника")
        assert b.profit_after_tax > 0
        assert b.margin_percent > 0

    def test_margin_definition_matches_profit_over_final(self):
        econ = _base_econ()
        b = compute_breakdown(2000, econ, category="Бытовая техника")
        expected_margin = b.profit_after_tax / b.price_final * 100
        assert b.margin_percent == pytest.approx(expected_margin, rel=1e-6)

    def test_commission_uses_category_and_scheme(self):
        # "Бытовая техника" = 15% FBO → FBS = +2% = 17%
        econ_fbo = _base_econ(scheme="FBO")
        econ_fbs = _base_econ(scheme="FBS")
        b_fbo = compute_breakdown(2000, econ_fbo, category="Бытовая техника")
        b_fbs = compute_breakdown(2000, econ_fbs, category="Бытовая техника")
        assert b_fbo.commission_pct == 15.0
        assert b_fbs.commission_pct == 17.0

    def test_fbo_vs_dbs_logistics_are_different(self):
        # У FBO логистика = функция объёма + склада.
        # У DBS логистика = delivery_cost селлера.
        econ_fbo = _base_econ(scheme="FBO")
        econ_dbs = _base_econ(scheme="DBS", delivery_cost=200, width=None, height=None, length=None)
        b_fbo = compute_breakdown(2000, econ_fbo, category="Бытовая техника")
        b_dbs = compute_breakdown(2000, econ_dbs, category="Бытовая техника")
        assert b_fbo.logistics_cost != b_dbs.logistics_cost
        assert b_dbs.logistics_cost == pytest.approx(200.0)

    def test_break_even_price_produces_near_zero_profit(self):
        econ = _base_econ()
        b = compute_breakdown(2000, econ, category="Бытовая техника")
        # Если поставить цену = break_even_price, profit_after_tax должна уйти в ≈0
        b2 = compute_breakdown(b.break_even_price, econ, category="Бытовая техника")
        # Допуск в ±1 ₽ — арифметика с округлениями тарифов
        assert abs(b2.profit_after_tax) < 1.0

    def test_zero_price_does_not_raise(self):
        econ = _base_econ()
        b = compute_breakdown(0, econ, category="Бытовая техника")
        # При нулевой цене margin определяем как 0 (а не NaN/деление на ноль)
        assert b.price_final == 0
        assert b.margin_percent == 0.0
        # При нулевой цене работаем в убыток: покрыть надо только переменные расходы
        assert b.profit_after_tax < 0
