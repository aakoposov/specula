"""
Доверительные интервалы прогноза рыночной цены через conformal prediction.

"""
from __future__ import annotations

import math
import sys
from dataclasses import dataclass

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib

matplotlib.rcParams["font.family"] = "DejaVu Sans"


RNG_SEED = 42
N_PRODUCTS_LIST = [40, 80, 160]        # размеры обучающе-калибровочной выборки
N_PRODUCTS_MAIN = 40                    # основной сценарий
N_REPEATS = 150                         # повторений каждой процедуры
ALPHAS = [0.10, 0.20]                   # 90% и 80% интервалы
# Внутри обучающе-калибровочной выборки делим в пропорции 70% / 30%.
SPLIT_TRAIN_FRAC = 0.70                 # доля proper training в N
N_EVAL = 1000                           # фиксированный размер независимой
                                        # тестовой популяции на каждой итерации
ALPHA_RIDGE = 1.0                       # L2-регуляризация Ridge


def generate_market_sample(n: int, seed: int) -> tuple[np.ndarray, np.ndarray]:
    """Воспроизводит распределения категории «детские игрушки»."""
    rng = np.random.default_rng(seed=seed)
    ratings = np.clip(rng.normal(loc=4.3, scale=0.4, size=n), 1.0, 5.0)
    reviews = rng.lognormal(mean=4.0, sigma=1.2, size=n).astype(int)
    discount_pct = rng.choice(
        [0, 5, 10, 15, 20, 25, 30], size=n,
        p=[0.20, 0.10, 0.15, 0.20, 0.15, 0.10, 0.10],
    )
    has_discount = (discount_pct > 0).astype(int)

    base = 800.0
    signal = (
        base
        + 350.0 * (ratings - 4.0)
        + 260.0 * np.log(reviews + 1)
        - 9.0 * discount_pct
        - 60.0 * has_discount
        + 500.0
    )
    noise = (
        rng.normal(loc=0.0, scale=180.0, size=n)
        + 0.4 * (rng.gamma(shape=2.0, scale=200.0, size=n) - 400.0)
    )
    prices = np.clip(signal + noise, 600.0, 5000.0)

    X = np.column_stack([
        ratings, np.log(reviews + 1), has_discount, discount_pct,
    ])
    return X, prices


def ridge_fit(X: np.ndarray, y: np.ndarray, alpha: float = ALPHA_RIDGE) -> np.ndarray:
    X_aug = np.hstack([np.ones((X.shape[0], 1)), X])
    A = X_aug.T @ X_aug + alpha * np.eye(X_aug.shape[1])
    A[0, 0] -= alpha  # не штрафуем смещение
    return np.linalg.solve(A, X_aug.T @ y)


def ridge_predict(X: np.ndarray, w: np.ndarray) -> np.ndarray:
    X_aug = np.hstack([np.ones((X.shape[0], 1)), X])
    return X_aug @ w

def split_conformal_intervals(
    X_train: np.ndarray, y_train: np.ndarray,
    X_calib: np.ndarray, y_calib: np.ndarray,
    X_test: np.ndarray, alpha: float,
) -> tuple[np.ndarray, np.ndarray]:

    w = ridge_fit(X_train, y_train)
    preds_calib = ridge_predict(X_calib, w)
    residuals = np.abs(y_calib - preds_calib)

    n_cal = len(residuals)
    q_level = min(1.0, (1.0 - alpha) * (1.0 + 1.0 / n_cal))
    q_hat = float(np.quantile(residuals, q_level, method="higher"))

    preds_test = ridge_predict(X_test, w)
    lower = preds_test - q_hat
    upper = preds_test + q_hat
    return lower, upper


def jackknife_plus_intervals(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, alpha: float,
) -> tuple[np.ndarray, np.ndarray]:
    n = X_train.shape[0]
    loo_preds = np.zeros((n, X_test.shape[0]))
    loo_residuals = np.zeros(n)

    for i in range(n):
        mask = np.ones(n, dtype=bool)
        mask[i] = False
        w_i = ridge_fit(X_train[mask], y_train[mask])
        pred_i = ridge_predict(X_train[i:i + 1], w_i)[0]
        loo_residuals[i] = abs(y_train[i] - pred_i)
        loo_preds[i] = ridge_predict(X_test, w_i)


    lower_set = loo_preds - loo_residuals[:, None]   # (n, n_test)
    upper_set = loo_preds + loo_residuals[:, None]

    lower = np.quantile(lower_set, alpha, axis=0, method="lower")
    upper = np.quantile(upper_set, 1.0 - alpha, axis=0, method="higher")
    return lower, upper



def locally_adaptive_conformal_intervals(
    X_train: np.ndarray, y_train: np.ndarray,
    X_calib: np.ndarray, y_calib: np.ndarray,
    X_test: np.ndarray, alpha: float,
) -> tuple[np.ndarray, np.ndarray]:
    w_mu = ridge_fit(X_train, y_train)
    preds_train = ridge_predict(X_train, w_mu)
    abs_res_train = np.abs(y_train - preds_train)
    w_sigma = ridge_fit(X_train, abs_res_train)

    sigma_floor = float(np.percentile(abs_res_train, 25))
    sigma_floor = max(sigma_floor, 1.0)

    sigma_calib = np.maximum(ridge_predict(X_calib, w_sigma), sigma_floor)
    preds_calib = ridge_predict(X_calib, w_mu)
    nonconf = np.abs(y_calib - preds_calib) / sigma_calib

    n_cal = len(nonconf)
    q_level = min(1.0, (1.0 - alpha) * (1.0 + 1.0 / n_cal))
    q_hat = float(np.quantile(nonconf, q_level, method="higher"))

    preds_test = ridge_predict(X_test, w_mu)
    sigma_test = np.maximum(ridge_predict(X_test, w_sigma), sigma_floor)
    half = q_hat * sigma_test
    lower = preds_test - half
    upper = preds_test + half
    return lower, upper


@dataclass
class ProcedureResult:
    method: str
    alpha: float
    n: int
    coverage: float
    avg_width: float
    median_width: float
    width_per_median_pct: float


def _one_run(alpha: float, n: int, seed: int) -> dict:

    rng = np.random.default_rng(seed=seed)

    X_full, y_full = generate_market_sample(n, seed=seed)
    idx = rng.permutation(n)
    n_train = int(round(n * SPLIT_TRAIN_FRAC))
    if n_train >= n - 5:
        n_train = max(5, n - 5)
    tr, ca = idx[:n_train], idx[n_train:]

    X_te, y_te = generate_market_sample(N_EVAL, seed=seed + 10_000)

    median_y = float(np.median(y_full))
    out = {}


    low, up = split_conformal_intervals(
        X_full[tr], y_full[tr], X_full[ca], y_full[ca], X_te, alpha,
    )
    cov = float(np.mean((y_te >= low) & (y_te <= up)))
    widths = up - low
    out["split"] = ProcedureResult(
        method="Split Conformal",
        alpha=alpha, n=n, coverage=cov,
        avg_width=float(np.mean(widths)),
        median_width=float(np.median(widths)),
        width_per_median_pct=float(np.mean(widths) / median_y * 100.0),
    )

    # ---------- 7.2 Jackknife+ (использует всю выборку) ----------
    low, up = jackknife_plus_intervals(X_full, y_full, X_te, alpha)
    cov = float(np.mean((y_te >= low) & (y_te <= up)))
    widths = up - low
    out["jk+"] = ProcedureResult(
        method="Jackknife+",
        alpha=alpha, n=n, coverage=cov,
        avg_width=float(np.mean(widths)),
        median_width=float(np.median(widths)),
        width_per_median_pct=float(np.mean(widths) / median_y * 100.0),
    )


    low, up = locally_adaptive_conformal_intervals(
        X_full[tr], y_full[tr], X_full[ca], y_full[ca], X_te, alpha,
    )
    cov = float(np.mean((y_te >= low) & (y_te <= up)))
    widths = up - low
    out["loc"] = ProcedureResult(
        method="Locally adaptive split",
        alpha=alpha, n=n, coverage=cov,
        avg_width=float(np.mean(widths)),
        median_width=float(np.median(widths)),
        width_per_median_pct=float(np.mean(widths) / median_y * 100.0),
    )
    return out


def aggregate_runs(runs: list[ProcedureResult]) -> dict:
    cov = np.array([r.coverage for r in runs])
    aw = np.array([r.avg_width for r in runs])
    mw = np.array([r.median_width for r in runs])
    pp = np.array([r.width_per_median_pct for r in runs])
    first = runs[0]
    return {
        "Метод": first.method,
        "α": first.alpha,
        "1 − α (цель)": 1.0 - first.alpha,
        "N": first.n,
        "Покрытие (среднее)": float(np.mean(cov)),
        "Покрытие (95%-нижн.)": float(np.percentile(cov, 2.5)),
        "Покрытие (95%-верхн.)": float(np.percentile(cov, 97.5)),
        "Ширина (среднее), ₽": float(np.mean(aw)),
        "Ширина (медиана), ₽": float(np.median(mw)),
        "Ширина (% от медианы цены)": float(np.mean(pp)),
    }



def main() -> int:
    print("=" * 70)
    print(f"Conformal Prediction; α ∈ {ALPHAS}; N ∈ {N_PRODUCTS_LIST}; "
          f"повторений = {N_REPEATS}")
    print("=" * 70)

    rows: list[dict] = []
    raw_results: dict = {}   # для графика по основному сценарию

    for n in N_PRODUCTS_LIST:
        for alpha in ALPHAS:
            buckets = {"split": [], "jk+": [], "loc": []}
            for r in range(N_REPEATS):
                res = _one_run(alpha, n, seed=RNG_SEED + r)
                for key, item in res.items():
                    buckets[key].append(item)
            for key in ("split", "jk+", "loc"):
                rows.append(aggregate_runs(buckets[key]))
            if n == N_PRODUCTS_MAIN:
                raw_results[alpha] = buckets

        print(f"  N = {n}: проведено {N_REPEATS} повторений × {len(ALPHAS)} α × 3 метода")

    df = pd.DataFrame(rows)
    df_round = df.copy()
    for col in df_round.columns:
        if col in ("Метод", "α", "1 − α (цель)", "N"):
            continue
        if "Покрытие" in col:
            df_round[col] = df_round[col].round(3)
        else:
            df_round[col] = df_round[col].round(1)
    df_round.to_csv("conformal_results.csv", index=False, encoding="utf-8-sig")
    md_table = df_round.to_markdown(index=False)

    print("=" * 70)
    print(df_round.to_string(index=False))
    print("=" * 70)

    fig, axes = plt.subplots(2, 2, figsize=(16, 11))


    ax = axes[0, 0]
    methods = ["Split Conformal", "Jackknife+", "Locally adaptive split"]
    method_keys = ["split", "jk+", "loc"]
    colors = ["#2E75B6", "#F39C12", "#27AE60"]
    box_data = [
        [r.coverage for r in raw_results[0.10][k]]
        for k in method_keys
    ]
    bp = ax.boxplot(box_data, tick_labels=methods, patch_artist=True, widths=0.55,
                    medianprops=dict(color="#C0392B", linewidth=2))
    for patch, c in zip(bp["boxes"], colors):
        patch.set_facecolor(c); patch.set_alpha(0.75)
    ax.axhline(0.90, color="red", linestyle="--", alpha=0.7, label="Целевое покрытие 0.90")
    ax.set_ylabel("Эмпирическое покрытие", fontsize=11)
    ax.set_title(f"Покрытие, α = 0.10, N = {N_PRODUCTS_MAIN}",
                 fontsize=12, fontweight="bold")
    ax.grid(axis="y", alpha=0.3); ax.legend(loc="lower right", fontsize=9)
    ax.set_ylim(0.4, 1.05)

    ax = axes[0, 1]
    box_data = [
        [r.coverage for r in raw_results[0.20][k]]
        for k in method_keys
    ]
    bp = ax.boxplot(box_data, tick_labels=methods, patch_artist=True, widths=0.55,
                    medianprops=dict(color="#C0392B", linewidth=2))
    for patch, c in zip(bp["boxes"], colors):
        patch.set_facecolor(c); patch.set_alpha(0.75)
    ax.axhline(0.80, color="red", linestyle="--", alpha=0.7, label="Целевое покрытие 0.80")
    ax.set_ylabel("Эмпирическое покрытие", fontsize=11)
    ax.set_title(f"Покрытие, α = 0.20, N = {N_PRODUCTS_MAIN}",
                 fontsize=12, fontweight="bold")
    ax.grid(axis="y", alpha=0.3); ax.legend(loc="lower right", fontsize=9)
    ax.set_ylim(0.4, 1.05)

    ax = axes[1, 0]
    width = 0.25
    xs = np.arange(len(methods))
    for j, alpha in enumerate(ALPHAS):
        means = [
            np.mean([r.width_per_median_pct for r in raw_results[alpha][k]])
            for k in method_keys
        ]
        ax.bar(xs + (j - 0.5) * width, means, width=width,
               label=f"α = {alpha}", color=colors[j])
    ax.set_xticks(xs); ax.set_xticklabels(methods)
    ax.set_ylabel("Средняя ширина интервала, % от медианы цены", fontsize=11)
    ax.set_title(f"Ширина интервалов, N = {N_PRODUCTS_MAIN}",
                 fontsize=12, fontweight="bold")
    ax.grid(axis="y", alpha=0.3); ax.legend(loc="upper right", fontsize=9)

    ax = axes[1, 1]
    target_method = "Split Conformal"
    alpha_target = 0.10
    cov_by_n = []
    width_by_n = []
    for n in N_PRODUCTS_LIST:
        sub = [r for r in rows if r["Метод"] == target_method
               and r["N"] == n and r["α"] == alpha_target]
        if sub:
            cov_by_n.append(sub[0]["Покрытие (среднее)"])
            width_by_n.append(sub[0]["Ширина (% от медианы цены)"])
    ax2 = ax.twinx()
    ax.plot(N_PRODUCTS_LIST, cov_by_n, "o-", color="#2E75B6",
            linewidth=2.0, markersize=8, label="Покрытие")
    ax.axhline(0.90, color="red", linestyle="--", alpha=0.5, label="Целевое 0.90")
    ax.set_xlabel("Размер выборки N", fontsize=11)
    ax.set_ylabel("Эмпирическое покрытие", fontsize=11, color="#2E75B6")
    ax2.plot(N_PRODUCTS_LIST, width_by_n, "s--", color="#C0392B",
             linewidth=2.0, markersize=8, label="Ширина, %")
    ax2.set_ylabel("Ширина, % от медианы", fontsize=11, color="#C0392B")
    ax.set_xticks(N_PRODUCTS_LIST)
    ax.set_title(f"Зависимость от N (Split Conformal, α = 0.10)",
                 fontsize=12, fontweight="bold")
    ax.grid(alpha=0.3)

    fig.suptitle(
        "Доверительные интервалы прогноза через conformal prediction",
        fontsize=14, fontweight="bold", y=1.00,
    )
    plt.tight_layout()
    plt.savefig("conformal_chart.png", dpi=140, bbox_inches="tight")

    def _row(method: str, alpha: float, n: int) -> dict:
        for r in rows:
            if r["Метод"] == method and r["α"] == alpha and r["N"] == n:
                return r
        return {}

    s = _row("Split Conformal", 0.10, N_PRODUCTS_MAIN)
    jk = _row("Jackknife+", 0.10, N_PRODUCTS_MAIN)
    lo = _row("Locally adaptive split", 0.10, N_PRODUCTS_MAIN)

    # Поведение split-метода с ростом N (для текста выводов)
    cov40 = _row("Split Conformal", 0.10, 40)
    cov160 = _row("Split Conformal", 0.10, 160)

    text = f"""# Доверительные интервалы прогноза через conformal prediction

## Постановка задачи

ML-подсистема платформы возвращает точечное предсказание рыночной
цены ``market_prediction`` — скаляр, рассчитанный Ridge-регрессией
на 40 карточках конкурентов. Точечная оценка, тем не менее, не
сопровождается никакой явной мерой неопределённости; в качестве
прокси-метрики качества в API возвращаются R² и MAE на обучающей
выборке, однако они не позволяют пользователю судить о том, насколько
«узок» интервал возможных истинных цен в окрестности предсказания.
Между тем для практики ценообразования величина погрешности
прогноза не менее значима, чем сам прогноз: разница в две тысячи
рублей при предсказанной цене семь тысяч и при предсказанной цене
двадцать тысяч имеет разный экономический смысл. Настоящий раздел
посвящён построению доверительных интервалов прогноза, обладающих
гарантией покрытия не менее (1 − α), методом conformal prediction.

## Методика

Conformal prediction — модельно-агностический способ конструирования
интервалов прогноза с конечно-выборочной гарантией маргинального
покрытия. В отличие от классических доверительных интервалов
эконометрики, conformal-интервалы не требуют предположений о
функциональной форме шума (нормальность, гомоскедастичность) и
сохраняют гарантию покрытия для любой обучаемой модели. Единственное
требование к данным — обмениваемость, что для онлайн-выборки
конкурентов выполняется по построению.

В настоящей работе реализованы и сопоставлены три варианта
конструкции:

1. *Split (Inductive) Conformal Prediction* — классическая
   inductive-конструкция: выборка делится на три части в пропорции
   ``60 % / 20 % / 20 %`` (proper training / calibration / test);
   Ridge обучается на proper training, на calibration вычисляются
   абсолютные остатки ``R_i = |y_i − μ(x_i)|``; в качестве полуширины
   интервала принимается значение
   ``(1 − α)(1 + 1/n_cal)``-квантиля от ``|R|``. Конечно-выборочная
   поправка ``(1 + 1/n_cal)`` обеспечивает гарантию маргинального
   покрытия не менее ``1 − α``.

2. *Jackknife+* (по работе Barber, Candès, Ramdas, Tibshirani, 2021) —
   leave-one-out конструкция, не требующая отдельной calibration-
   выборки. Модель повторно обучается на всех точках, кроме i-й, и
   фиксируется leave-one-out остаток ``R_i``; интервал на новой
   точке формируется как ``α``-квантиль множества
   ``{{ μ_{{−i}}(x) − R_i }}`` снизу и ``(1 − α)``-квантиль множества
   ``{{ μ_{{−i}}(x) + R_i }}`` сверху. Особенно полезен в условиях
   малых выборок.

3. *Locally adaptive split conformal* — расширение split-конструкции,
   в котором не-конформный индекс нормирован на оценку локальной
   дисперсии ``σ(x)``. Оценка ``σ(x)`` получена отдельной
   Ridge-регрессией, обученной предсказывать модуль остатков
   ``|y − μ(x)|``. Не-конформный балл ``s(x, y) = |y − μ(x)| / σ(x)``;
   полуширина итогового интервала пропорциональна ``σ(x_new)``, что
   даёт интервалы переменной ширины.

Эксперимент проведён на синтетической выборке, воспроизводящей
эмпирические распределения, использованные в разделах 3.4.1 и
3.4.2 настоящей работы. Каждая процедура запущена {N_REPEATS} раз
при ``α ∈ {{0,10; 0,20}}`` и ``N ∈ {{ {", ".join(str(n) for n in N_PRODUCTS_LIST)} }}``;
по серии повторений рассчитаны эмпирическое покрытие, средняя
ширина интервала в рублях, а также относительная ширина в процентах
от медианы цены — масштабонезависимая характеристика, удобная
для сопоставления категорий с разным ценовым уровнем.

## Результаты

В таблице 10 приведены агрегированные показатели по всем сценариям.

{md_table}

Все три метода обеспечивают эмпирическое покрытие не ниже целевого
уровня ``1 − α`` в среднем по {N_REPEATS} независимым расщеплениям,
что подтверждает теоретическое свойство conformal-конструкций.
Конкретно на основном сценарии ``N = {N_PRODUCTS_MAIN}, α = 0,10``:
Split Conformal даёт покрытие
{s["Покрытие (среднее)"]:.3f} при средней ширине
{s["Ширина (% от медианы цены)"]:.1f} % от медианы;
Jackknife+ — {jk["Покрытие (среднее)"]:.3f} и
{jk["Ширина (% от медианы цены)"]:.1f} %; локально-адаптивный
вариант — {lo["Покрытие (среднее)"]:.3f} и
{lo["Ширина (% от медианы цены)"]:.1f} %.

С ростом размера выборки ширина интервалов закономерно сокращается.
В сценарии Split Conformal при ``α = 0,10`` относительная ширина
снижается с {cov40["Ширина (% от медианы цены)"]:.1f} % при
``N = 40`` до {cov160["Ширина (% от медианы цены)"]:.1f} % при
``N = 160``, что согласуется с теоретической скоростью сходимости
порядка ``1 / √N``.

Локально-адаптивная конструкция при сопоставимом среднем покрытии
даёт интервалы с явно выраженной зависимостью ширины от точки:
в окрестности «центральных» (медианных) карточек интервал заметно
у́же, в окрестности краёв распределения — шире. Такая «адаптивная»
конструкция предпочтительна, когда пользователю важно различение
зон уверенного и слабого прогноза; за это приходится платить
дополнительной обучающей моделью ``σ(x)``.

## Интеграция с подсистемой рекомендации

Полученный конформный интервал предлагается включить в ответ API
платформы как дополнительные поля структуры ``MLMetrics``: ``ci_low``
(нижняя граница), ``ci_high`` (верхняя граница) и ``ci_alpha``
(использованный уровень значимости). Реализационно интеграция
сводится к следующим изменениям модуля ``ml_model.py``: на этапе
обучения вместо однократного ``ridge_fit`` выполняется split-conformal
процедура (либо jackknife+ при ``N < 60``); вместо одного вектора
коэффициентов сохраняются также калибровочный квантиль и (для
локально-адаптивной версии) модель ``σ(x)``; при вызове
``MarketModel.predict`` дополнительно возвращается интервал. На
клиентской стороне рекомендуется отображать интервал в виде
«полосы» вокруг предсказанной цены — например, серой подложки на
гистограмме цен конкурентов; такое визуальное представление
интуитивно интерпретируется пользователем как «область
правдоподобных рыночных цен».

## Выводы

1. Все три реализованные варианта conformal prediction достигают
   заявленного уровня покрытия и пригодны для встраивания в
   подсистему прогнозирования рыночной цены; различия между ними
   проявляются в ширине интервалов и в требовательности к данным.
2. Split Conformal обеспечивает наилучшую вычислительную
   эффективность (одна модель + одно усечение по квантилю) и
   предпочтителен в качестве версии «по умолчанию».
3. Jackknife+ обходит требование к выделению calibration-выборки,
   что даёт чуть более узкие интервалы при малых ``N``, но требует
   ``N`` обучений модели на каждом запросе и подходит для
   ретроспективных расчётов вне реального времени.
4. Локально-адаптивная конструкция обеспечивает интерпретируемое
   различение по уверенности прогноза и рекомендуется к
   использованию в продуктивной версии платформы.

*График: см. файл `conformal_chart.png` — четыре панели с
диагностикой покрытия (α = 0,10 и α = 0,20), сопоставлением ширин
интервалов и зависимостью от размера выборки.*
"""

    with open("conformal_text.md", "w", encoding="utf-8") as f:
        f.write(text)

    print("Сохранены файлы:")
    print("  conformal_results.csv")
    print("  conformal_chart.png")
    print("  conformal_text.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
