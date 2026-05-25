import { useMemo, useState } from "react";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Star,
  Package,
  Loader2,
  ShoppingBag,
  AlertCircle,
  Info,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

import { api, ApiError } from "../lib/api";
import type { CompetitorsResponse, Marketplace } from "../lib/api";

// ─────────── Хелперы форматирования ───────────

const rub = (n: number) => `${Math.round(n).toLocaleString("ru-RU")}₽`;

/** Строим гистограмму распределения цен на 8 бакетов по реальным данным. */
function buildDistribution(prices: number[]) {
  if (!prices.length) return [];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max === min) return [{ range: `${Math.round(min)}₽`, count: prices.length }];

  const n = 8;
  const step = (max - min) / n;
  const buckets = Array.from({ length: n }, (_, i) => {
    const lo = min + step * i;
    const hi = min + step * (i + 1);
    return { lo, hi, count: 0 };
  });
  for (const p of prices) {
    let idx = Math.floor((p - min) / step);
    if (idx >= n) idx = n - 1;
    buckets[idx].count += 1;
  }
  return buckets.map((b) => ({
    range: `${Math.round(b.lo)}–${Math.round(b.hi)}`,
    count: b.count,
  }));
}

export function CompetitorAnalysis() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMarketplace, setSelectedMarketplace] = useState<Marketplace | "">("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CompetitorsResponse | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery || !selectedMarketplace) return;

    setIsLoading(true);
    setError(null);
    setData(null);

    try {
      const resp = await api.searchCompetitors(searchQuery, selectedMarketplace as Marketplace);
      setData(resp);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Не удалось связаться с сервером. Проверьте, запущен ли бэкенд на :8000.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Распределение цен из реальных данных
  const distribution = useMemo(
    () => buildDistribution(data?.products.map((p) => p.price) ?? []),
    [data],
  );

  // Пик распределения — для подписи под графиком
  const peakBucket = useMemo(() => {
    if (!distribution.length) return null;
    return distribution.reduce((a, b) => (a.count > b.count ? a : b));
  }, [distribution]);

  const segments = data?.segments ?? [];
  const ecoSeg = segments.find((s) => s.name === "Эконом");
  const medSeg = segments.find((s) => s.name === "Средний");
  const premSeg = segments.find((s) => s.name === "Премиум");

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6">
      {/* Форма поиска */}
      <div
        className="rounded-2xl p-4 md:p-6"
        style={{
          background: "#ffffff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
        }}
      >
        <div className="mb-6">
          <h2 className="text-slate-800">Поиск товара для анализа</h2>
          <p className="text-xs text-slate-400 mt-1">
            Введите название товара и выберите маркетплейс — платформа спарсит до 40 товаров и посчитает статистику
          </p>
        </div>
        <form onSubmit={handleSearch} className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Название товара */}
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Название товара
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Например: iPhone 14 128GB"
                  className="w-full h-[44px] pl-11 pr-4 rounded-lg border border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-slate-800 placeholder:text-slate-400"
                  required
                />
              </div>
            </div>

            {/* Выбор маркетплейса */}
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Маркетплейс
              </label>
              <div className="relative">
                <ShoppingBag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10" />
                <select
                  value={selectedMarketplace}
                  onChange={(e) => setSelectedMarketplace(e.target.value as Marketplace)}
                  className="w-full h-[44px] pl-11 pr-10 rounded-lg border border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-slate-800 bg-white appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2394a3b8'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                    backgroundPosition: "right 0.75rem center",
                    backgroundRepeat: "no-repeat",
                    backgroundSize: "1.25rem",
                  }}
                  required
                >
                  <option value="" disabled>
                    Выберите маркетплейс
                  </option>
                  <option value="wildberries">Wildberries</option>
                  <option value="yandex_market">Яндекс Маркет</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isLoading || !searchQuery || !selectedMarketplace}
              className="px-8 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-indigo-600 disabled:active:scale-100 flex items-center justify-center gap-2 shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Анализируем...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Начать анализ
                </>
              )}
            </button>
            {(searchQuery || selectedMarketplace) && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedMarketplace("");
                  setData(null);
                  setError(null);
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors text-sm"
              >
                Очистить
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Ошибка */}
      {error && (
        <div className="rounded-2xl p-4 bg-red-50 border border-red-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-red-800">Не удалось получить данные</div>
            <div className="text-xs text-red-600 mt-1">{error}</div>
          </div>
        </div>
      )}

      {/* Анимация загрузки */}
      {isLoading && (
        <div
          className="rounded-2xl p-6 md:p-12 flex flex-col items-center justify-center"
          style={{
            background: "#ffffff",
            boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
          }}
        >
          <div className="relative mb-6">
            <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
          </div>
          <h3 className="text-slate-800 mb-2">Собираем данные с маркетплейса</h3>
          <p className="text-slate-500 text-sm text-center max-w-md">
            Открываем {selectedMarketplace === "wildberries" ? "Wildberries" : "Яндекс Маркет"},
            имитируем поведение пользователя, ждём рендер карточек и вытаскиваем до 40 товаров. Это
            занимает 15–30 секунд.
          </p>
        </div>
      )}

      {/* Результаты анализа */}
      {data && !isLoading && (
        <>
          {/* Баннер демо-режима */}
          {data.is_demo && (
            <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-amber-900">
                  Показаны демонстрационные данные
                </div>
                <div className="text-xs text-amber-700 mt-1">
                  {data.demo_reason === "antibot"
                    ? "Маркетплейс временно заблокировал автоматический парсинг (антибот-защита). Повторите запрос через 5–10 минут или воспользуйтесь VPN."
                    : "Не удалось получить реальные данные с маркетплейса. Платформа сгенерировала демо-таблицу, чтобы вы могли оценить работу алгоритмов."}
                </div>
              </div>
            </div>
          )}

          {/* 1. Базовый анализ рынка */}
          <div
            className="rounded-2xl p-4 md:p-6"
            style={{
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <h3 className="text-slate-800 mb-4">Базовый анализ рынка</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <div className="p-3 md:p-4 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-green-600" />
                  <span className="text-xs text-slate-500">Минимальная</span>
                </div>
                <div className="text-lg md:text-2xl font-bold text-slate-800">{rub(data.stats.min)}</div>
              </div>
              <div className="p-3 md:p-4 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-red-600" />
                  <span className="text-xs text-slate-500">Максимальная</span>
                </div>
                <div className="text-lg md:text-2xl font-bold text-slate-800">{rub(data.stats.max)}</div>
              </div>
              <div className="p-3 md:p-4 rounded-xl bg-indigo-50">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs text-slate-500">Средняя</span>
                </div>
                <div className="text-lg md:text-2xl font-bold text-indigo-600">{rub(data.stats.avg)}</div>
              </div>
              <div className="p-3 md:p-4 rounded-xl bg-amber-50">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="w-4 h-4 text-amber-600" />
                  <span className="text-xs text-slate-500">Медианная</span>
                </div>
                <div className="text-lg md:text-2xl font-bold text-amber-600">{rub(data.stats.median)}</div>
              </div>
            </div>
          </div>

          {/* 2. Сегментация рынка */}
          <div
            className="rounded-2xl p-4 md:p-6"
            style={{
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <h3 className="text-slate-800 mb-4">Сегментация рынка по квартилям</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
              <div className="p-5 rounded-xl border-2 border-green-200 bg-green-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-green-800">Эконом сегмент</h4>
                  <span className="text-xs px-2 py-1 rounded-full bg-green-200 text-green-700">
                    {ecoSeg ? `${ecoSeg.share_percent}%` : "—"}
                  </span>
                </div>
                <div className="text-sm text-green-700 mb-2">
                  {ecoSeg ? `${rub(ecoSeg.min_price)} – ${rub(ecoSeg.max_price)}` : "—"}
                </div>
                <div className="text-xs text-green-600">
                  {ecoSeg ? `${ecoSeg.count} предложений` : "нет данных"}
                </div>
                <p className="text-xs text-green-600 mt-3">
                  Цены ниже Q1 ({rub(data.stats.q1)}). Конкуренция по цене.
                </p>
              </div>
              <div className="p-5 rounded-xl border-2 border-indigo-200 bg-indigo-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-indigo-800">Средний сегмент</h4>
                  <span className="text-xs px-2 py-1 rounded-full bg-indigo-200 text-indigo-700">
                    {medSeg ? `${medSeg.share_percent}%` : "—"}
                  </span>
                </div>
                <div className="text-sm text-indigo-700 mb-2">
                  {medSeg ? `${rub(medSeg.min_price)} – ${rub(medSeg.max_price)}` : "—"}
                </div>
                <div className="text-xs text-indigo-600">
                  {medSeg ? `${medSeg.count} предложений` : "нет данных"}
                </div>
                <p className="text-xs text-indigo-600 mt-3">
                  Межквартильный диапазон Q1–Q3. Основная масса рынка.
                </p>
              </div>
              <div className="p-5 rounded-xl border-2 border-amber-200 bg-amber-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-amber-800">Премиум сегмент</h4>
                  <span className="text-xs px-2 py-1 rounded-full bg-amber-200 text-amber-700">
                    {premSeg ? `${premSeg.share_percent}%` : "—"}
                  </span>
                </div>
                <div className="text-sm text-amber-700 mb-2">
                  {premSeg ? `${rub(premSeg.min_price)} – ${rub(premSeg.max_price)}` : "—"}
                </div>
                <div className="text-xs text-amber-600">
                  {premSeg ? `${premSeg.count} предложений` : "нет данных"}
                </div>
                <p className="text-xs text-amber-600 mt-3">
                  Цены выше Q3 ({rub(data.stats.q3)}). Высокий рейтинг и доверие.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Таблица конкурентов */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div className="px-4 md:px-6 py-3 md:py-4 border-b border-slate-100">
              <h3 className="text-slate-800">Конкуренты ({data.products.length})</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Детальная информация по каждому найденному предложению
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    <th className="text-left px-6 py-3 text-xs text-slate-500 font-medium">Позиция</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Товар</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Продавец</th>
                    <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium">Цена</th>
                    <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Рейтинг</th>
                    <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Отзывы</th>
                    <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Скидка</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((comp) => {
                    const hasDiscount =
                      (comp.old_price && comp.old_price > comp.price) ||
                      (comp.discount_percent !== null && comp.discount_percent > 0);
                    const productLink = (
                      <div className="text-slate-800 font-medium max-w-md truncate">
                        {comp.name}
                      </div>
                    );
                    return (
                      <tr
                        key={`${comp.position}-${comp.name}`}
                        className="border-t border-slate-50 hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-semibold text-xs">
                            #{comp.position}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {comp.url ? (
                            <a
                              href={comp.url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-indigo-600 transition-colors"
                            >
                              {productLink}
                            </a>
                          ) : (
                            productLink
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-slate-600 text-xs">{comp.seller ?? "—"}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="font-semibold text-slate-800">{rub(comp.price)}</div>
                          {comp.old_price && comp.old_price > comp.price && (
                            <div className="text-xs text-slate-400 line-through">
                              {rub(comp.old_price)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          {comp.rating !== null ? (
                            <div className="flex items-center justify-center gap-1">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              <span className="text-slate-700 font-medium">{comp.rating}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="text-slate-600">
                            {comp.reviews !== null ? comp.reviews.toLocaleString("ru-RU") : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          {hasDiscount ? (
                            <span className="inline-flex items-center px-2 py-1 rounded-full bg-red-50 text-red-600 text-xs font-medium">
                              {comp.discount_percent ? `-${comp.discount_percent}%` : "Есть"}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Ценовое распределение */}
          <div
            className="rounded-2xl p-4 md:p-6"
            style={{
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <h3 className="text-slate-800 mb-2">Ценовое распределение</h3>
            <p className="text-xs text-slate-400 mb-6">
              Гистограмма построена по реально спарсенным данным ({data.products.length} товаров), 8 равных бакетов
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={distribution} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "Количество предложений",
                    angle: -90,
                    position: "insideLeft",
                    style: { fontSize: 11, fill: "#64748b" },
                  }}
                />
                <Tooltip
                  contentStyle={{
                    background: "#1e293b",
                    border: "none",
                    borderRadius: 10,
                    fontSize: 12,
                    color: "#e2e8f0",
                  }}
                  cursor={{ fill: "rgba(99,102,241,0.05)" }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            {peakBucket && (
              <div className="mt-4 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                <p className="text-sm text-indigo-800">
                  <strong>Рыночная норма:</strong> Наибольшая плотность предложений ({peakBucket.count} из{" "}
                  {data.products.length}) — в диапазоне <strong>{peakBucket.range}₽</strong>. Это
                  ориентир для ценовой стратегии.
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Пустое состояние */}
      {!data && !isLoading && !error && (
        <div
          className="rounded-2xl p-6 md:p-12 flex flex-col items-center justify-center"
          style={{
            background: "#ffffff",
            boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)",
          }}
        >
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
            <Search className="w-8 h-8 text-indigo-600" />
          </div>
          <h3 className="text-slate-800 mb-2">Начните анализ конкурентов</h3>
          <p className="text-slate-500 text-sm text-center max-w-md">
            Введите название товара и выберите маркетплейс — платформа откроет сайт,
            спарсит карточки и покажет актуальную таблицу.
          </p>
        </div>
      )}
    </div>
  );
}
