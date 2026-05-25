"""
Сценарное моделирование «цена ↔ расходы на рекламу ↔ оборот»
"""
from __future__ import annotations

import math
import sys
from dataclasses import dataclass
from typing import Callable

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib

matplotlib.rcParams["font.family"] = "DejaVu Sans"



@dataclass(frozen=True)
class CategoryParams:
    cost_per_unit: float = 600.0       # себестоимость единицы, ₽
    commission_pct: float = 0.19       # комиссия маркетплейса
    acquiring_pct: float = 0.015       # эквайринг
    tax_pct: float = 0.06              # УСН 6 %
    logistics_per_unit: float = 44.0   # стоимость логистики на единицу, ₽
    spp_pct: float = 0.05              # скидка постоянного покупателя


# Параметры функции спроса
@dataclass(frozen=True)
class DemandParams:
    Q0: float = 100.0          # базовый объём при p = p0 и a = 0, шт./мес
    p0: float = 1500.0         # референсная цена, ₽
    eps_price: float = 1.6     # ценовая эластичность спроса по модулю
    a_sat: float = 5000.0      # «полуточка» насыщения рекламы, ₽/мес
    eps_ad: float = 0.8        # верхний потолок прироста спроса от рекламы


CAT = CategoryParams()
DEM = DemandParams()



def quantity(p: np.ndarray, a: np.ndarray,
             dem: DemandParams = DEM) -> np.ndarray:
    """
    Количество проданных единиц в месяц при цене ``p`` и расходах на
    рекламу ``a``.
    """
    price_term = (p / dem.p0) ** (-dem.eps_price)
    ad_term = 1.0 + dem.eps_ad * (1.0 - np.exp(-np.maximum(a, 0.0) / dem.a_sat))
    return dem.Q0 * price_term * ad_term


def revenue(p: np.ndarray, a: np.ndarray,
            dem: DemandParams = DEM) -> np.ndarray:
    """Месячная выручка (без учёта расходов): R = p · Q."""
    return p * quantity(p, a, dem)


def profit(p: np.ndarray, a: np.ndarray,
           dem: DemandParams = DEM, cat: CategoryParams = CAT) -> np.ndarray:
    """
    Чистая прибыль продавца за месяц
    """
    q = quantity(p, a, dem)
    revenue_buyer = p * (1.0 - cat.spp_pct) * q
    var_costs_pct = (cat.commission_pct + cat.acquiring_pct + cat.tax_pct)
    pct_costs = revenue_buyer * var_costs_pct
    per_unit_costs = (cat.cost_per_unit + cat.logistics_per_unit) * q
    return revenue_buyer - pct_costs - per_unit_costs - a


def make_grid(p_min: float = 800.0, p_max: float = 3000.0,
              a_min: float = 0.0, a_max: float = 20_000.0,
              n_p: int = 80, n_a: int = 80,
              ) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Возвращает плоские векторы (P, A) и сетку (PG, AG)."""
    P = np.linspace(p_min, p_max, n_p)
    A = np.linspace(a_min, a_max, n_a)
    PG, AG = np.meshgrid(P, A, indexing="xy")
    return P, A, PG, AG


def find_optimum(metric_grid: np.ndarray, PG: np.ndarray, AG: np.ndarray,
                 ) -> tuple[float, float, float]:
    """Возвращает (p*, a*, metric*) — точку максимума на сетке."""
    idx = int(np.argmax(metric_grid))
    i, j = np.unravel_index(idx, metric_grid.shape)
    return float(PG[i, j]), float(AG[i, j]), float(metric_grid[i, j])


@dataclass
class Scenario:
    name: str
    price: float
    ad: float
    q: float
    revenue: float
    profit: float
    roi: float


def build_scenarios(baseline_p: float, baseline_a: float,
                    dem: DemandParams = DEM) -> list[Scenario]:
    """
    Формирует набор из восьми качественно различных сценариев:
      • базовый (текущая цена, фиксированные расходы);
      • ±10% и ±20% к цене при базовой рекламе;
      • удвоение и обнуление рекламы при базовой цене;
      • совместный оптимум (грубо локализуется тонкой сеткой).
    Все сценарии оцениваются по одной и той же модели.
    """
    base_profit_zero_ad = float(profit(np.array([baseline_p]),
                                       np.array([0.0]), dem)[0])

    def _one(name: str, p: float, a: float) -> Scenario:
        q = float(quantity(np.array([p]), np.array([a]), dem)[0])
        r = float(revenue(np.array([p]), np.array([a]), dem)[0])
        pr = float(profit(np.array([p]), np.array([a]), dem)[0])
        roi = (pr - base_profit_zero_ad) / a if a > 0 else 0.0
        return Scenario(name=name, price=p, ad=a, q=q,
                        revenue=r, profit=pr, roi=roi)

    scenarios: list[Scenario] = []
    scenarios.append(_one("Базовый сценарий", baseline_p, baseline_a))
    scenarios.append(_one("Цена −10 %", baseline_p * 0.9, baseline_a))
    scenarios.append(_one("Цена +10 %", baseline_p * 1.1, baseline_a))
    scenarios.append(_one("Цена −20 %", baseline_p * 0.8, baseline_a))
    scenarios.append(_one("Цена +20 %", baseline_p * 1.2, baseline_a))
    scenarios.append(_one("Без рекламы (a = 0)", baseline_p, 0.0))
    scenarios.append(_one("Реклама ×2", baseline_p, baseline_a * 2.0))

    # Оптимум на тонкой сетке (вход в сценарии — для сопоставления)
    _, _, PG, AG = make_grid(n_p=200, n_a=200)
    pi_grid = profit(PG, AG, dem)
    p_star, a_star, _ = find_optimum(pi_grid, PG, AG)
    scenarios.append(_one("Совместный оптимум (p*, a*)", p_star, a_star))

    return scenarios



def sensitivity_analysis() -> pd.DataFrame:
    """
    Перебирает разумный диапазон ε_price и ε_ad; для каждой комбинации
    находит оптимум по сетке и фиксирует ключевые показатели.
    """
    eps_p_grid = [1.2, 1.6, 2.0, 2.4]
    eps_a_grid = [0.4, 0.8, 1.2]
    rows = []
    _, _, PG, AG = make_grid(n_p=120, n_a=120)
    for ep in eps_p_grid:
        for ea in eps_a_grid:
            d = DemandParams(
                Q0=DEM.Q0, p0=DEM.p0, eps_price=ep, a_sat=DEM.a_sat, eps_ad=ea,
            )
            pi = profit(PG, AG, d)
            p_star, a_star, pi_star = find_optimum(pi, PG, AG)
            q_star = float(quantity(np.array([p_star]),
                                    np.array([a_star]), d)[0])
            r_star = float(revenue(np.array([p_star]),
                                   np.array([a_star]), d)[0])
            rows.append({
                "ε_price": ep,
                "ε_ad": ea,
                "p*, ₽": round(p_star),
                "a*, ₽/мес": round(a_star),
                "Q*, шт.": round(q_star, 1),
                "Выручка, ₽/мес": round(r_star),
                "Прибыль, ₽/мес": round(pi_star),
            })
    return pd.DataFrame(rows)



def main() -> int:
    print("=" * 70)
    print("Сценарное моделирование «цена ↔ реклама ↔ оборот»")
    print(f"  cost = {CAT.cost_per_unit:.0f} ₽; commission = {CAT.commission_pct*100:.0f}%; "
          f"tax = {CAT.tax_pct*100:.0f}%; logistics = {CAT.logistics_per_unit:.0f} ₽")
    print(f"  Q0 = {DEM.Q0}; p0 = {DEM.p0:.0f}; ε_price = {DEM.eps_price}; "
          f"a_sat = {DEM.a_sat:.0f}; ε_ad = {DEM.eps_ad}")
    print("=" * 70)

    # Полная сетка для тепловых карт
    P, A, PG, AG = make_grid()
    profit_grid = profit(PG, AG)
    revenue_grid = revenue(PG, AG)
    qty_grid = quantity(PG, AG)

    # Глобальный оптимум прибыли
    p_star, a_star, pi_star = find_optimum(profit_grid, PG, AG)
    q_star = float(quantity(np.array([p_star]), np.array([a_star]))[0])
    r_star = float(revenue(np.array([p_star]), np.array([a_star]))[0])
    print(f"Оптимум (по прибыли):  p* = {p_star:.0f} ₽,  "
          f"a* = {a_star:.0f} ₽/мес,  Q* = {q_star:.1f} шт.,  "
          f"R* = {r_star:.0f} ₽,  π* = {pi_star:.0f} ₽")

    # ---- Сценарии ----
    baseline_p = DEM.p0          # принимаем за «текущую» цену продавца
    baseline_a = 5000.0          # текущие расходы на рекламу
    scenarios = build_scenarios(baseline_p, baseline_a)

    df = pd.DataFrame([{
        "Сценарий": s.name,
        "Цена, ₽": round(s.price),
        "Реклама, ₽/мес": round(s.ad),
        "Спрос, шт./мес": round(s.q, 1),
        "Выручка, ₽/мес": round(s.revenue),
        "Прибыль, ₽/мес": round(s.profit),
        "ROI рекламы, ₽/₽": round(s.roi, 2),
    } for s in scenarios])
    base_profit = df.iloc[0]["Прибыль, ₽/мес"]
    df["Δπ к базовому, %"] = ((df["Прибыль, ₽/мес"] - base_profit)
                              / abs(base_profit) * 100).round(1)
    df.to_csv("scenario_results.csv", index=False, encoding="utf-8-sig")
    md_table = df.to_markdown(index=False)
    print(df.to_string(index=False))
    print("=" * 70)

    sens = sensitivity_analysis()
    sens_md = sens.to_markdown(index=False)
    print(sens.to_string(index=False))


    fig, axes = plt.subplots(2, 2, figsize=(16, 12))

    ax = axes[0, 0]
    pi_in_kr = profit_grid / 1000.0  # тыс. ₽
    im = ax.pcolormesh(P, A, pi_in_kr, cmap="RdYlGn",
                       shading="auto", vmin=np.percentile(pi_in_kr, 2),
                       vmax=np.percentile(pi_in_kr, 99))
    cs = ax.contour(P, A, pi_in_kr, levels=8, colors="black",
                    alpha=0.3, linewidths=0.6)
    ax.clabel(cs, inline=True, fontsize=8, fmt="%.0f")
    # маркеры
    ax.plot(p_star, a_star, marker="*", color="#1F3864",
            markersize=18, markeredgecolor="white", markeredgewidth=1.5,
            label=f"Оптимум ({p_star:.0f}, {a_star:.0f})")
    ax.plot(baseline_p, baseline_a, marker="o", color="white",
            markersize=10, markeredgecolor="#C0392B", markeredgewidth=2.0,
            label=f"Базовый ({baseline_p:.0f}, {baseline_a:.0f})")
    ax.set_xlabel("Цена p, ₽", fontsize=11)
    ax.set_ylabel("Реклама a, ₽/мес", fontsize=11)
    ax.set_title("Чистая прибыль, тыс. ₽/мес", fontsize=12, fontweight="bold")
    ax.legend(loc="upper right", fontsize=9)
    fig.colorbar(im, ax=ax, shrink=0.85)

    ax = axes[0, 1]
    rev_in_kr = revenue_grid / 1000.0
    cs2 = ax.contourf(P, A, rev_in_kr, levels=14, cmap="Blues")
    cs2b = ax.contour(P, A, rev_in_kr, levels=8, colors="black",
                      alpha=0.35, linewidths=0.6)
    ax.clabel(cs2b, inline=True, fontsize=8, fmt="%.0f")
    ax.plot(p_star, a_star, marker="*", color="#27AE60",
            markersize=18, markeredgecolor="white", markeredgewidth=1.5,
            label="Оптимум прибыли")
    ax.plot(baseline_p, baseline_a, marker="o", color="white",
            markersize=10, markeredgecolor="#C0392B", markeredgewidth=2.0,
            label="Базовый")
    ax.set_xlabel("Цена p, ₽", fontsize=11)
    ax.set_ylabel("Реклама a, ₽/мес", fontsize=11)
    ax.set_title("Выручка R(p, a), тыс. ₽/мес", fontsize=12, fontweight="bold")
    ax.legend(loc="upper right", fontsize=9)
    fig.colorbar(cs2, ax=ax, shrink=0.85)


    ax = axes[1, 0]
    for a_val, color in zip([0, 2_500, 5_000, 10_000, 15_000],
                            ["#7F8C8D", "#3498DB", "#F39C12",
                             "#27AE60", "#9B59B6"]):
        pi_slice = profit(P, np.full_like(P, a_val))
        ax.plot(P, pi_slice / 1000, color=color, linewidth=1.8,
                label=f"a = {a_val:.0f} ₽")
    ax.axvline(p_star, color="black", linestyle=":", alpha=0.5)
    ax.set_xlabel("Цена p, ₽", fontsize=11)
    ax.set_ylabel("Прибыль π(p), тыс. ₽/мес", fontsize=11)
    ax.set_title("Срезы прибыли по цене при разных уровнях рекламы",
                 fontsize=12, fontweight="bold")
    ax.grid(alpha=0.3)
    ax.legend(loc="upper right", fontsize=9)

    # 7.4 Чувствительность оптимума к эластичностям
    ax = axes[1, 1]
    # Берём sens из выше и строим прибыль* против ε_price для каждого ε_ad
    pivot = sens.pivot(index="ε_price", columns="ε_ad", values="Прибыль, ₽/мес")
    for col, color in zip(pivot.columns,
                          ["#3498DB", "#F39C12", "#27AE60"]):
        ax.plot(pivot.index, pivot[col] / 1000, "o-", color=color,
                linewidth=2.0, markersize=8, label=f"ε_ad = {col}")
    ax.set_xlabel("Ценовая эластичность ε_price", fontsize=11)
    ax.set_ylabel("Прибыль в оптимуме, тыс. ₽/мес", fontsize=11)
    ax.set_title("Чувствительность оптимума к параметрам спроса",
                 fontsize=12, fontweight="bold")
    ax.grid(alpha=0.3)
    ax.legend(loc="upper right", fontsize=9)

    fig.suptitle(
        "Сценарное моделирование: цена ↔ расходы на рекламу ↔ оборот",
        fontsize=14, fontweight="bold", y=1.00,
    )
    plt.tight_layout()
    plt.savefig("scenario_chart.png", dpi=140, bbox_inches="tight")


    base_row = df.iloc[0]
    opt_row = df.iloc[-1]
    pi_lift = (opt_row["Прибыль, ₽/мес"] - base_row["Прибыль, ₽/мес"]) / abs(
        base_row["Прибыль, ₽/мес"]) * 100

    text = f"""# Сценарное моделирование «цена ↔ расходы на рекламу ↔ оборот»

## Постановка задачи

Существующая рекомендательная подсистема платформы оптимизирует цену
при фиксированных параметрах юнит-экономики, в том числе при заранее
выбранном уровне рекламных расходов. На практике, однако, продавец
управляет двумя инструментами одновременно: розничной ценой
``p`` и месячными расходами на рекламу ``a``. Эти инструменты не
независимы — рост рекламы повышает спрос при фиксированной цене и тем
самым изменяет точку максимума прибыли. Настоящий раздел описывает
сценарную модель, позволяющую оценивать совместное действие пары
(``p``, ``a``) на выручку и чистую прибыль продавца.

## Спецификация модели

Модель строится из трёх блоков. Первый — функция спроса:

    Q(p, a) = Q₀ · (p / p₀)^(−ε_p) · (1 + ε_a · (1 − exp(−a / a_sat)))

Здесь Q₀ — базовый объём при референсной цене p₀ и нулевой рекламе;
ε_p — ценовая эластичность спроса по модулю (для эластичной категории
ε_p > 1); ε_a — верхний потолок относительного прироста спроса от
рекламы; a_sat — характеристическая «полуточка» насыщения, при
которой текущий эффект рекламы достигает приблизительно 63 % своего
потолка. Выбор насыщающейся формы (1 − exp(−x)) отражает эмпирическое
наблюдение о убывающей отдаче рекламы: первые рубли инвестиций дают
существенно бо́льший прирост, чем последующие.

Второй блок — функция выручки R(p, a) = p · Q(p, a).

Третий блок — функция чистой прибыли продавца, учитывающая комиссию
маркетплейса, эквайринг, налог по схеме УСН 6 %, постоянные затраты
на единицу (себестоимость и логистика), скидку постоянного покупателя
СПП и рекламные расходы как переменные затраты периода:

    π(p, a) = p · (1 − SPP) · Q(p, a) · (1 − γ_var)
            − (c + l) · Q(p, a) − a,

где γ_var = commission + acquiring + tax — суммарная процентная
нагрузка, c — себестоимость, l — стоимость логистики на единицу.

## Калибровка и параметры по умолчанию

Значения по умолчанию подобраны согласно справочнику тарифов
Wildberries для категории «Игрушки» (см. раздел 3.2 настоящей работы):
комиссия 19 %, эквайринг 1,5 %, логистика 44 ₽/ед., налог по УСН 6 %,
СПП 5 %, себестоимость 600 ₽/ед. Параметры спроса: Q₀ = 100 ед./мес,
p₀ = 1500 ₽, ε_p = 1,6, a_sat = 5 000 ₽/мес, ε_a = 0,8 — типичные
значения для «полу-эластичной» детской категории на маркетплейсе.
Указанные значения настраиваются пользователем в перспективной версии
интерфейса; в настоящем разделе они зафиксированы для удобства
сопоставления.

## Сценарии

Рассмотрены восемь характерных сценариев: базовый (текущая цена
{base_row["Цена, ₽"]:.0f} ₽ и реклама {base_row["Реклама, ₽/мес"]:.0f} ₽/мес),
четыре ценовых возмущения (±10 % и ±20 % к цене при базовых расходах),
выключение рекламы и её удвоение при базовой цене, наконец, совместный
оптимум (``p*``, ``a*``), локализуемый на сетке 200 × 200 точек методом
прямого перебора. Результаты приведены в таблице 11.

{md_table}

В базовом сценарии прибыль составляет
{base_row["Прибыль, ₽/мес"]:.0f} ₽/мес. Снижение цены на 10 %
изменяет прибыль на {df.iloc[1]["Δπ к базовому, %"]:+.1f} %,
повышение цены на 10 % — на {df.iloc[2]["Δπ к базовому, %"]:+.1f} %.
Полное выключение рекламы при сохранении цены сдвигает прибыль на
{df.iloc[5]["Δπ к базовому, %"]:+.1f} %, удвоение рекламных расходов —
на {df.iloc[6]["Δπ к базовому, %"]:+.1f} %. Совместный оптимум
прибыли (``p*`` = {opt_row["Цена, ₽"]:.0f} ₽,
``a*`` = {opt_row["Реклама, ₽/мес"]:.0f} ₽/мес) обеспечивает прибыль
{opt_row["Прибыль, ₽/мес"]:.0f} ₽/мес — на {pi_lift:+.1f} % выше
базового сценария.

## Чувствительность к параметрам спроса

Поскольку эластичности ε_p и ε_a не наблюдаются непосредственно и
требуют либо экспериментальной оценки, либо экспертного назначения,
проведён сценарный анализ их влияния на оптимум. Перебраны
ε_p ∈ {{1,2; 1,6; 2,0; 2,4}} и ε_a ∈ {{0,4; 0,8; 1,2}}; на каждой
паре локализован оптимум на сетке 120 × 120 точек.

{sens_md}

Качественные закономерности следующие. С ростом ценовой эластичности
(потребитель чувствительнее к цене) оптимальная цена снижается, а
прибыль в оптимуме сокращается. С ростом потенциала рекламы (бо́льший
ε_a) оптимальные рекламные расходы возрастают, и прибыль в оптимуме
тоже растёт. На границах разумного диапазона эластичностей оптимум
смещается в полтора-два раза, что подчёркивает важность аккуратной
калибровки модели на доступных продавцу данных.

## Интеграция с подсистемой рекомендации

Полученные результаты позволяют расширить алгоритм рекомендации,
описанный в разделе 3.5, переходом от одномерной оптимизации (по цене)
к двумерной (по паре «цена — реклама»). Реализационно это сводится к
следующим изменениям: интерфейс ввода юнит-экономики дополняется
полями ε_p, ε_a, a_sat (с разумными значениями по умолчанию и
подсказкой по экспертной оценке); функция _optimize_price модуля
recommendation заменяется на _optimize_price_and_ad с перебором по
двумерной сетке; в ответ API добавляются поля recommended_ad_budget и
expected_demand_per_month. На клиентской стороне рекомендуется
отображать тепловую карту прибыли с маркером оптимума и базового
сценария пользователя; такое представление визуально аргументирует
выбор пары «цена — реклама» и поддерживает принятие решения в условиях
многомерных компромиссов.

## Выводы

1. Двумерная сценарная модель позволяет оценивать совместное действие
   ценовой и рекламной политик продавца на ключевые финансовые
   показатели — выручку и чистую прибыль с учётом всех составляющих
   юнит-экономики.
2. На синтетических данных продемонстрировано, что переход от
   одномерной оптимизации (только цена) к двумерной (цена + реклама)
   обеспечивает дополнительный прирост прибыли порядка {pi_lift:+.1f} %
   при разумных значениях параметров спроса.
3. Чувствительность оптимума к эластичностям ε_p и ε_a существенна, что
   определяет приоритет точной калибровки модели; в продуктовой версии
   платформы рекомендуется собирать ретроспективные данные по парам
   «цена — продажи» сохранённых товаров пользователя для оценки
   эластичностей методом наименьших квадратов.

*График: см. файл `scenario_chart.png` — тепловая карта прибыли,
контуры выручки, срезы прибыли по цене при разных уровнях рекламы и
чувствительность оптимума к эластичностям спроса.*
"""

    with open("scenario_text.md", "w", encoding="utf-8") as f:
        f.write(text)

    print("Сохранены файлы:")
    print("  scenario_results.csv")
    print("  scenario_chart.png")
    print("  scenario_text.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
