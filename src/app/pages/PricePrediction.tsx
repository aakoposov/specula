import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Search,
  Info,
  Loader2,
  AlertCircle,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Package,
  Star,
  BarChart3,
  Download,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
} from "recharts";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/ui/tooltip";
import { api, ApiError } from "../lib/api";
import type { CompetitorsResponse, Marketplace, PriceRecommendResponse } from "../lib/api";

// ── Вспомогательное ─────────────────────────────────
const rub = (n: number) => `${Math.round(n).toLocaleString("ru-RU")}₽`;

function buildDistribution(prices: number[]) {
  if (!prices.length) return [];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max === min) return [{ range: `${Math.round(min)}₽`, count: prices.length }];
  const n = 8;
  const step = (max - min) / n;
  const buckets = Array.from({ length: n }, (_, i) => ({
    lo: min + step * i,
    hi: min + step * (i + 1),
    count: 0,
  }));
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

interface Product {
  name: string;
  category: string;
  warehouse?: string;
}

const mockProducts: Product[] = [
  { name: "Электросталь", category: "Автомобильные товары" },
  { name: "Коледино", category: "Автоэлектроника" },
  { name: "Подольск", category: "Автоэлектроника" },
  { name: "Казань", category: "Автоэлектроника" },
  { name: "Астана", category: "Автоэлектроника" },
  { name: "Атакент", category: "Автоэлектроника" },
];

const warehouses = [
  "Коледино",
  "Электросталь",
  "Белая дача",
  "Белые Столбы",
  "Вёшки",
  "Екатеринбург - Испытателей 14г",
  "Екатеринбург - Перспективный 12",
  "Краснодар",
  "СЦ Кузнецк",
  "Санкт-Петербург Уткина Заводь",
  "Санкт-Петербург Шушары",
  "Тула",
  "Хабаровск",
  "Чехов 2",
];

const categories = [
  { name: "Автомобильные товары", subcategories: ["Салфетки для авто", "Блоки подогрева воды с тонкой очисткой", "Коврики автомобильные", "Шторы автомобильные", "Аксессуары для автокресел", "Защита картера"] },
  { name: "Автоэлектроника", subcategories: [] },
  { name: "Аксессуары", subcategories: [] },
  { name: "Аксессуары для волос", subcategories: [] },
  { name: "Аксессуары для малышей", subcategories: [] },
  { name: "Аксессуары для обуви", subcategories: [] },
  { name: "Алкогольная продукция", subcategories: [] },
  { name: "Белье", subcategories: [] },
  { name: "Белье для малышей", subcategories: [] },
  { name: "Бижутерия", subcategories: [] },
  { name: "Бытовая техника", subcategories: [] },
  { name: "Восстановленные", subcategories: [] },
  { name: "Все для садоводства", subcategories: [] },
  { name: "Головные уборы", subcategories: [] },
  { name: "Детское питание", subcategories: [] },
  { name: "Для праздника", subcategories: [] },
  { name: "Дом", subcategories: [] },
  { name: "Запчасти для авто", subcategories: [] },
  { name: "Здоровье", subcategories: [] },
  { name: "Игровые консоли и игры", subcategories: [] },
  { name: "Игрушки", subcategories: [] },
  { name: "Канцелярские товары", subcategories: [] },
];

const taxSystems = ["УСН 1%", "УСН 6%", "УСН 7%", "УСН 15%", "ОСНО 20%"];

type WorkScheme = "FBS" | "FBO" | "DBS" | "Экспресс";

const workSchemes: WorkScheme[] = ["FBS", "FBO", "DBS", "Экспресс"];

export function PricePrediction() {
  const [productName, setProductName] = useState("");
  const [selectedWarehouse, setSelectedWarehouse] = useState("Коледино");
  const [showWarehouseDropdown, setShowWarehouseDropdown] = useState(false);
  const [showCategorySearch, setShowCategorySearch] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [categorySearchQuery, setCategorySearchQuery] = useState("");

  // Scheme selection
  const [selectedScheme, setSelectedScheme] = useState<WorkScheme>("FBO");

  // Form fields - common
  const [costSelfCost, setCostSelfCost] = useState("");
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState("");
  const [commissionVAT, setCommissionVAT] = useState("");

  // Dimensions (for FBO)
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [length, setLength] = useState("");

  // Costs (for FBS, DBS, Express)
  const [monthlyStorageCost, setMonthlyStorageCost] = useState("");
  const [deliveryCost, setDeliveryCost] = useState("");

  // Common costs
  const [adCost, setAdCost] = useState("");
  const [additionalCost, setAdditionalCost] = useState("");

  const [selectedTaxSystem, setSelectedTaxSystem] = useState("УСН 1%");

  const [selectedMarketplace, setSelectedMarketplace] = useState<Marketplace>("wildberries");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [result, setResult] = useState<PriceRecommendResponse | null>(null);

  // Двухэтапный флоу: данные анализа рынка (этап 1) и раскрытие формы экономики
  const [marketData, setMarketData] = useState<CompetitorsResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [economyOpen, setEconomyOpen] = useState(false);

  // PDF экспорт
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Если пришли из «Мои товары» с предзаполненным товаром — заполняем форму
  useEffect(() => {
    const raw = sessionStorage.getItem("prefilled_product");
    if (!raw) return;
    try {
      const p = JSON.parse(raw);
      setProductName(p.name ?? "");
      setSelectedMarketplace(p.marketplace ?? "wildberries");
      setSelectedCategory(p.category ?? "");
      setCostSelfCost(String(p.cost_self_cost ?? ""));
      setPricePerUnit(String(p.price_per_unit ?? ""));
      setDiscountPercentage(String(p.discount_percent ?? ""));
      setCommissionVAT(String(p.spp_percent ?? ""));
      setSelectedWarehouse(p.warehouse ?? "Коледино");
      setWidth(p.width ? String(p.width) : "");
      setHeight(p.height ? String(p.height) : "");
      setLength(p.length ? String(p.length) : "");
      setMonthlyStorageCost(p.monthly_storage_cost ? String(p.monthly_storage_cost) : "");
      setDeliveryCost(p.delivery_cost ? String(p.delivery_cost) : "");
      setAdCost(String(p.ad_cost ?? ""));
      setAdditionalCost(String(p.additional_cost ?? ""));
      setSelectedTaxSystem(p.tax_system ?? "УСН 1%");
      setSelectedScheme(p.scheme ?? "FBO");
    } catch {
      /* ignore */
    } finally {
      sessionStorage.removeItem("prefilled_product");
    }
  }, []);

  const handleDownloadPdf = async () => {
    if (!result) return;
    setIsDownloadingPdf(true);
    try {
      await api.downloadPdfReport(result, productName, selectedCategory || null);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Не удалось связаться с сервером";
      alert(`PDF не сформировался:\n\n${message}`);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const distribution = useMemo(
    () => buildDistribution(marketData?.products.map((p) => p.price) ?? []),
    [marketData],
  );

  const handleAnalyzeMarket = async () => {
    if (!productName.trim()) {
      setMarketError("Введите название товара");
      return;
    }
    setIsAnalyzing(true);
    setMarketError(null);
    setMarketData(null);
    setResult(null);
    try {
      const resp = await api.searchCompetitors(productName.trim(), selectedMarketplace);
      setMarketData(resp);
      // Автоматически раскрываем блок экономики — предлагаем следующий шаг
      setEconomyOpen(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setMarketError(err.message);
      } else {
        setMarketError("Не удалось связаться с сервером. Проверьте бэкенд на :8000.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const pickCategory = (cat: string) => {
    setSelectedCategory(cat);
    setShowCategorySearch(false);
  };

  const toNumber = (s: string): number => {
    const n = parseFloat(String(s).replace(",", ".").replace(/\s/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const handleCalculate = async () => {
    if (!productName.trim()) {
      setCalcError("Сначала проанализируйте рынок (кнопка выше)");
      return;
    }
    if (!marketData) {
      setCalcError("Сначала нажмите «Проанализировать рынок»");
      return;
    }
    setIsCalculating(true);
    setCalcError(null);
    setResult(null);
    try {
      const resp = await api.recommendPrice(
        productName.trim(),
        selectedMarketplace,
        selectedCategory || null,
        {
          cost_self_cost: toNumber(costSelfCost),
          price_per_unit: toNumber(pricePerUnit),
          discount_percent: toNumber(discountPercentage),
          spp_percent: toNumber(commissionVAT),
          warehouse: selectedScheme === "FBO" ? selectedWarehouse : null,
          width: selectedScheme === "FBO" ? toNumber(width) || null : null,
          height: selectedScheme === "FBO" ? toNumber(height) || null : null,
          length: selectedScheme === "FBO" ? toNumber(length) || null : null,
          monthly_storage_cost:
            selectedScheme !== "FBO" ? toNumber(monthlyStorageCost) || null : null,
          delivery_cost: selectedScheme !== "FBO" ? toNumber(deliveryCost) || null : null,
          ad_cost: toNumber(adCost),
          additional_cost: toNumber(additionalCost),
          tax_system: selectedTaxSystem,
          scheme: selectedScheme,
        },
        marketData,
      );
      setResult(resp);
    } catch (err) {
      if (err instanceof ApiError) {
        setCalcError(err.message);
      } else {
        setCalcError(
          "Не удалось связаться с сервером. Проверьте, запущен ли бэкенд на :8000.",
        );
      }
    } finally {
      setIsCalculating(false);
    }
  };

  const toggleCategory = (categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  };

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(categorySearchQuery.toLowerCase())
  );

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6">
      <div className="space-y-4">
          {/* Search Product */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <div className="mb-4">
              <label className="block text-sm text-slate-600 mb-2">Введите название товара для расчета</label>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-3">
                <div className="relative">
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Поиск"
                    className="w-full px-4 py-2.5 pr-10 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                  />
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
                <select
                  value={selectedMarketplace}
                  onChange={(e) => setSelectedMarketplace(e.target.value as Marketplace)}
                  className="px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400 bg-white cursor-pointer"
                >
                  <option value="wildberries">Wildberries</option>
                  <option value="yandex_market">Яндекс Маркет</option>
                </select>
              </div>
              {selectedCategory && (
                <div className="mt-2 text-xs text-slate-500">
                  Категория: <span className="font-medium text-slate-700">{selectedCategory}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("")}
                    className="ml-2 text-indigo-500 hover:underline"
                  >
                    очистить
                  </button>
                </div>
              )}
            </div>

            {/* Category Search Button */}
            <button
              onClick={() => setShowCategorySearch(!showCategorySearch)}
              className="w-full px-4 py-2.5 border border-indigo-500 text-indigo-600 rounded-lg text-sm hover:bg-indigo-50 transition-colors"
            >
              Поиск товара по категориям
            </button>

            {/* Category Search Dropdown */}
            {showCategorySearch && (
              <div className="mt-4 border border-slate-200 rounded-lg overflow-hidden">
                <div className="p-3 border-b border-slate-200 bg-slate-50">
                  <div className="relative">
                    <input
                      type="text"
                      value={categorySearchQuery}
                      onChange={(e) => setCategorySearchQuery(e.target.value)}
                      placeholder="Поиск"
                      className="w-full px-4 py-2 pr-10 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {filteredCategories.map((category) => (
                    <div key={category.name} className="border-b border-slate-100 last:border-b-0">
                      <div className="w-full flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <button
                          onClick={() => pickCategory(category.name)}
                          className="flex-1 px-4 py-3 text-left"
                        >
                          <span className="text-sm text-purple-800">{category.name}</span>
                        </button>
                        {category.subcategories.length > 0 && (
                          <button
                            onClick={() => toggleCategory(category.name)}
                            className="px-4 py-3"
                          >
                            {expandedCategories.has(category.name) ? (
                              <ChevronUp size={16} className="text-purple-600" />
                            ) : (
                              <ChevronDown size={16} className="text-purple-600" />
                            )}
                          </button>
                        )}
                      </div>
                      {expandedCategories.has(category.name) && category.subcategories.length > 0 && (
                        <div className="bg-white border-t border-slate-100">
                          {category.subcategories.map((sub) => (
                            <button
                              key={sub}
                              onClick={() => pickCategory(sub)}
                              className="w-full px-6 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              {sub}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Кнопка «Проанализировать рынок» — запуск Этапа 1 */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <button
              onClick={handleAnalyzeMarket}
              disabled={isAnalyzing || !productName.trim()}
              className="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Анализируем рынок…
                </>
              ) : (
                <>
                  <Search size={18} />
                  Проанализировать рынок
                </>
              )}
            </button>
            {!marketData && !isAnalyzing && (
              <p className="text-xs text-slate-400 mt-2 text-center">
                Первый этап: спарсим 40 конкурентов и посчитаем статистику рынка
              </p>
            )}
          </div>

          {/* Market analysis error */}
          {marketError && (
            <div className="rounded-2xl p-4 bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-red-800">Не удалось получить данные</div>
                <div className="text-xs text-red-600 mt-1">{marketError}</div>
              </div>
            </div>
          )}

          {/* ── ЭТАП 1: Анализ рынка ──────────────────────────────── */}
          {marketData && !isAnalyzing && (
            <>
              {/* Баннер демо-режима */}
              {marketData.is_demo && (
                <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <Info className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-amber-900">Показаны демонстрационные данные</div>
                    <div className="text-xs text-amber-700 mt-1">
                      {marketData.demo_reason === "antibot"
                        ? "Маркетплейс временно заблокировал автоматический парсинг. Повторите через 5–10 минут или воспользуйтесь VPN."
                        : "Не удалось получить реальные данные. Платформа сгенерировала реалистичную таблицу, чтобы вы могли оценить работу алгоритмов."}
                    </div>
                  </div>
                </div>
              )}

              {/* Базовый анализ рынка — четыре карточки */}
              <div className="rounded-2xl p-4 md:p-6 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <h3 className="text-slate-800 font-semibold mb-4">Базовый анализ рынка</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  <div className="p-3 md:p-4 rounded-xl bg-slate-50">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingDown className="w-4 h-4 text-green-600" />
                      <span className="text-xs text-slate-500">Минимальная</span>
                    </div>
                    <div className="text-lg md:text-2xl font-bold text-slate-800">{rub(marketData.stats.min)}</div>
                  </div>
                  <div className="p-3 md:p-4 rounded-xl bg-slate-50">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-red-600" />
                      <span className="text-xs text-slate-500">Максимальная</span>
                    </div>
                    <div className="text-lg md:text-2xl font-bold text-slate-800">{rub(marketData.stats.max)}</div>
                  </div>
                  <div className="p-3 md:p-4 rounded-xl bg-indigo-50">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs text-slate-500">Средняя</span>
                    </div>
                    <div className="text-lg md:text-2xl font-bold text-indigo-600">{rub(marketData.stats.avg)}</div>
                  </div>
                  <div className="p-3 md:p-4 rounded-xl bg-amber-50">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="w-4 h-4 text-amber-600" />
                      <span className="text-xs text-slate-500">Медианная</span>
                    </div>
                    <div className="text-lg md:text-2xl font-bold text-amber-600">{rub(marketData.stats.median)}</div>
                  </div>
                </div>
              </div>

              {/* Сегменты */}
              <div className="rounded-2xl p-4 md:p-6 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <h3 className="text-slate-800 font-semibold mb-4">Сегментация рынка по квартилям</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {["Эконом", "Средний", "Премиум"].map((segName) => {
                    const seg = marketData.segments.find((s) => s.name === segName);
                    const palette =
                      segName === "Эконом"
                        ? { border: "border-green-200", bg: "bg-green-50", h: "text-green-800", sub: "text-green-700" }
                        : segName === "Средний"
                        ? { border: "border-indigo-200", bg: "bg-indigo-50", h: "text-indigo-800", sub: "text-indigo-700" }
                        : { border: "border-amber-200", bg: "bg-amber-50", h: "text-amber-800", sub: "text-amber-700" };
                    return (
                      <div key={segName} className={`p-5 rounded-xl border-2 ${palette.border} ${palette.bg}`}>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className={`font-semibold ${palette.h}`}>{segName} сегмент</h4>
                          {seg && (
                            <span className={`text-xs px-2 py-1 rounded-full bg-white ${palette.sub}`}>
                              {seg.share_percent}%
                            </span>
                          )}
                        </div>
                        <div className={`text-sm ${palette.sub} mb-2`}>
                          {seg ? `${rub(seg.min_price)} – ${rub(seg.max_price)}` : "—"}
                        </div>
                        <div className={`text-xs ${palette.sub}`}>
                          {seg ? `${seg.count} предложений` : "нет данных"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Таблица конкурентов (кратко — первые 10) */}
              <div className="rounded-2xl overflow-hidden bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <div className="px-4 md:px-6 py-3 md:py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-slate-800 font-semibold">Конкуренты ({marketData.products.length})</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Полная таблица всех спарсенных товаров</p>
                  </div>
                </div>
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0" style={{ background: "#f8fafc" }}>
                      <tr>
                        <th className="text-left px-6 py-3 text-xs text-slate-500 font-medium">#</th>
                        <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Товар</th>
                        <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Продавец</th>
                        <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium">Цена</th>
                        <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Рейтинг</th>
                        <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Отзывы</th>
                      </tr>
                    </thead>
                    <tbody>
                      {marketData.products.map((comp) => (
                        <tr key={`${comp.position}-${comp.name}`} className="border-t border-slate-50 hover:bg-slate-50">
                          <td className="px-6 py-3">
                            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">
                              {comp.position}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-800 max-w-md truncate">{comp.name}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-600 text-xs">{comp.seller ?? "—"}</div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="font-semibold text-slate-800">{rub(comp.price)}</div>
                            {comp.old_price && comp.old_price > comp.price && (
                              <div className="text-xs text-slate-400 line-through">{rub(comp.old_price)}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {comp.rating !== null ? (
                              <div className="flex items-center justify-center gap-1">
                                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                <span className="text-slate-700">{comp.rating}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="text-slate-600 text-xs">
                              {comp.reviews !== null ? comp.reviews.toLocaleString("ru-RU") : "—"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Гистограмма */}
              <div className="rounded-2xl p-4 md:p-6 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <h3 className="text-slate-800 font-semibold mb-2">Ценовое распределение</h3>
                <p className="text-xs text-slate-400 mb-6">
                  Гистограмма по реально спарсенным {marketData.products.length} товарам, 8 равных бакетов
                </p>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <RTooltip cursor={{ fill: "rgba(99,102,241,0.05)" }} />
                    <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Переход к этапу 2 — аккордеон */}
              <div
                className="rounded-2xl p-5 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 cursor-pointer hover:from-indigo-100 hover:to-purple-100 transition-colors"
                onClick={() => setEconomyOpen(!economyOpen)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="text-slate-800 font-semibold">Этап 2 — Рассчитать юнит-экономику</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Введите свои расходы — платформа посчитает прибыль и сравнит с рынком
                      </p>
                    </div>
                  </div>
                  {economyOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-600" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-600" />
                  )}
                </div>
              </div>
            </>
          )}

          {/* ── ЭТАП 2: Форма юнит-экономики (развёрнутая) ───────── */}
          {marketData && economyOpen && (
          <>
          {/* Price Calculation Fields */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 mb-4">
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  Себестоимость
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Полная стоимость производства или закупки товара, включая все расходы</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={costSelfCost}
                  onChange={(e) => setCostSelfCost(e.target.value)}
                  placeholder="Введите себестоимость"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  Цена без скидки, ₽
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Базовая цена товара до применения каких-либо скидок</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={pricePerUnit}
                  onChange={(e) => setPricePerUnit(e.target.value)}
                  placeholder="Введите цену"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 mb-4">
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  Скидка продавца, %
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Процент скидки, которую вы как продавец предоставляете покупателям</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(e.target.value)}
                  placeholder="Введите скидку"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  СПП %
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Скидка постоянного покупателя (СПП) - дополнительная скидка для лояльных клиентов маркетплейса</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={commissionVAT}
                  onChange={(e) => setCommissionVAT(e.target.value)}
                  placeholder="Выплата СПП"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>

          {/* Work Scheme Selection */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <label className="block text-sm text-slate-500 mb-3 flex items-center gap-1">
              Схема работы с маркетплейсом
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info size={14} className="text-slate-400 cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 text-white max-w-xs">
                  <p>Выберите схему сотрудничества с Wildberries</p>
                </TooltipContent>
              </Tooltip>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {workSchemes.map((scheme) => (
                <button
                  key={scheme}
                  onClick={() => setSelectedScheme(scheme)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    selectedScheme === scheme
                      ? "bg-indigo-100 text-indigo-700 border-2 border-indigo-500"
                      : "bg-slate-100 text-slate-600 border-2 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  {scheme}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Fields Based on Scheme */}
          {selectedScheme === "FBO" && (
            <>
              {/* Warehouse Selection for FBO */}
              <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <label className="block text-sm text-slate-500 mb-3 flex items-center gap-1">
                  Склад
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Выберите склад Wildberries, с которого будет осуществляться отгрузка товара</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <div className="relative">
                  <button
                    onClick={() => setShowWarehouseDropdown(!showWarehouseDropdown)}
                    className="w-full px-4 py-3 bg-slate-100 rounded-lg text-left flex items-center justify-between hover:bg-slate-200 transition-colors"
                  >
                    <span className="text-sm text-slate-800">{selectedWarehouse}</span>
                    {showWarehouseDropdown ? (
                      <ChevronUp size={18} className="text-slate-600" />
                    ) : (
                      <ChevronDown size={18} className="text-slate-600" />
                    )}
                  </button>
                  {showWarehouseDropdown && (
                    <div className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                      {warehouses.map((warehouse) => (
                        <button
                          key={warehouse}
                          onClick={() => {
                            setSelectedWarehouse(warehouse);
                            setShowWarehouseDropdown(false);
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          {warehouse}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Dimensions for FBO */}
              <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <div className="grid grid-cols-3 gap-2 md:gap-4">
                  <div>
                    <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                      Ширина упак., см
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info size={14} className="text-slate-400 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="bg-slate-800 text-white max-w-xs">
                          <p>Ширина упаковки товара в сантиметрах</p>
                        </TooltipContent>
                      </Tooltip>
                    </label>
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      placeholder="15"
                      className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                      Высота упак., см
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info size={14} className="text-slate-400 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="bg-slate-800 text-white max-w-xs">
                          <p>Высота упаковки товара в сантиметрах</p>
                        </TooltipContent>
                      </Tooltip>
                    </label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="5"
                      className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                      Длина упак., см
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info size={14} className="text-slate-400 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="bg-slate-800 text-white max-w-xs">
                          <p>Длина упаковки товара в сантиметрах</p>
                        </TooltipContent>
                      </Tooltip>
                    </label>
                    <input
                      type="number"
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      placeholder="10"
                      className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {(selectedScheme === "FBS" || selectedScheme === "DBS" || selectedScheme === "Экспресс") && (
            <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                <div>
                  <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                    Стоимость хранения в месяц, ₽
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info size={14} className="text-slate-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white max-w-xs">
                        <p>Ежемесячная стоимость хранения товара на складе</p>
                      </TooltipContent>
                    </Tooltip>
                  </label>
                  <input
                    type="text"
                    value={monthlyStorageCost}
                    onChange={(e) => setMonthlyStorageCost(e.target.value)}
                    placeholder="Введите стоимость"
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                    Стоимость доставки, ₽
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info size={14} className="text-slate-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white max-w-xs">
                        <p>Стоимость доставки товара от вашего склада или до покупателя</p>
                      </TooltipContent>
                    </Tooltip>
                  </label>
                  <input
                    type="text"
                    value={deliveryCost}
                    onChange={(e) => setDeliveryCost(e.target.value)}
                    placeholder="Введите стоимость"
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Common Additional Costs */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  Расходы на рекламу, ₽
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Затраты на продвижение товара (внутренняя реклама WB, внешняя реклама)</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={adCost}
                  onChange={(e) => setAdCost(e.target.value)}
                  placeholder="Введите стоимость"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-2 flex items-center gap-1">
                  Доп. расходы, ₽
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={14} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Прочие дополнительные расходы (упаковка, маркировка, этикетки и т.д.)</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={additionalCost}
                  onChange={(e) => setAdditionalCost(e.target.value)}
                  placeholder="Введите доп. расходы"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>

          {/* Tax System */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <label className="block text-sm text-slate-500 mb-3 flex items-center gap-1">
              Система налогообложения
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info size={14} className="text-slate-400 cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 text-white max-w-xs">
                  <p>Выберите систему налогообложения вашего бизнеса для корректного расчета налоговых отчислений</p>
                </TooltipContent>
              </Tooltip>
            </label>
            <div className="flex flex-wrap gap-2">
              {taxSystems.map((tax) => (
                <button
                  key={tax}
                  onClick={() => setSelectedTaxSystem(tax)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedTaxSystem === tax
                      ? "bg-amber-100 text-amber-800 border border-amber-300"
                      : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  {tax}
                </button>
              ))}
            </div>
          </div>

          {/* Calculate Button */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <button
              onClick={handleCalculate}
              disabled={isCalculating || !productName.trim() || !marketData}
              className="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCalculating ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Считаем прибыль…
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Рассчитать прибыль по этой цене
                </>
              )}
            </button>
          </div>
          </>
          )}

          {/* Calculation error */}
          {calcError && (
            <div className="rounded-2xl p-4 bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-red-800">Расчёт не выполнен</div>
                <div className="text-xs text-red-600 mt-1">{calcError}</div>
              </div>
            </div>
          )}

          {/* Recommendation result */}
          {result && !isCalculating && (
            <div className="space-y-4">
              {/* Рекомендуемая цена */}
              <div className="rounded-2xl p-4 md:p-6 bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg">
                <div className="flex items-start justify-between flex-wrap gap-3 md:gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wide opacity-80 mb-1">
                      Рекомендованная оптимальная цена
                    </div>
                    <div className="text-3xl md:text-5xl font-bold">
                      {Math.round(result.recommended_price).toLocaleString("ru-RU")} ₽
                    </div>
                    <div className="text-xs md:text-sm opacity-90 mt-2">
                      Конкурентный диапазон Q1–Q3:{" "}
                      <strong>
                        {Math.round(result.competitive_range[0]).toLocaleString("ru-RU")}–
                        {Math.round(result.competitive_range[1]).toLocaleString("ru-RU")} ₽
                      </strong>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wide opacity-80 mb-1">
                      Индекс конкурентности
                    </div>
                    <div className="text-2xl md:text-4xl font-bold">{result.competitiveness_index}/10</div>
                    <div className="text-xs opacity-80 mt-1">
                      {result.competitiveness_index >= 7
                        ? "высокая конкуренция"
                        : result.competitiveness_index >= 4
                        ? "умеренная"
                        : "ниша свободна"}
                    </div>
                  </div>
                </div>
                <p className="text-sm mt-4 bg-white/10 rounded-lg p-3 leading-relaxed">
                  {result.reasoning}
                </p>
                <div className="mt-4 flex items-center justify-end">
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloadingPdf}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-medium disabled:opacity-50"
                  >
                    {isDownloadingPdf ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Формируем PDF…
                      </>
                    ) : (
                      <>
                        <Download size={16} />
                        Скачать отчёт (PDF)
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* ML-модель */}
              {result.ml && (
                <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                  <h3 className="text-slate-800 font-semibold mb-3">ML-модель рынка</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Алгоритм</div>
                      <div className="font-medium text-slate-800">{result.ml.algorithm}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Обучающая выборка</div>
                      <div className="font-medium text-slate-800">{result.ml.n_train} товаров</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">R² (качество)</div>
                      <div className="font-medium text-slate-800">{result.ml.r2}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">MAE (ошибка)</div>
                      <div className="font-medium text-slate-800">{Math.round(result.ml.mae)} ₽</div>
                    </div>
                  </div>
                  <div className="mt-3 p-3 rounded-lg bg-indigo-50 text-sm text-indigo-800">
                    Предсказание рыночной цены для товара с вашими характеристиками:{" "}
                    <strong>{Math.round(result.ml.market_prediction).toLocaleString("ru-RU")} ₽</strong>
                  </div>
                </div>
              )}

              {/* Три сценария */}
              <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <h3 className="text-slate-800 font-semibold mb-4">Три ценовых сценария</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  {result.scenarios.map((sc) => {
                    const palette =
                      sc.name === "Эконом"
                        ? { border: "border-green-200", bg: "bg-green-50", h: "text-green-800", sub: "text-green-700" }
                        : sc.name === "Средний"
                        ? { border: "border-indigo-200", bg: "bg-indigo-50", h: "text-indigo-800", sub: "text-indigo-700" }
                        : { border: "border-amber-200", bg: "bg-amber-50", h: "text-amber-800", sub: "text-amber-700" };
                    return (
                      <div key={sc.name} className={`p-5 rounded-xl border-2 ${palette.border} ${palette.bg}`}>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className={`font-semibold ${palette.h}`}>{sc.name}</h4>
                          <span className={`text-xs px-2 py-1 rounded-full bg-white ${palette.sub}`}>
                            спрос: {sc.expected_demand}
                          </span>
                        </div>
                        <div className={`text-2xl md:text-3xl font-bold ${palette.h}`}>
                          {Math.round(sc.price).toLocaleString("ru-RU")} ₽
                        </div>
                        <div className={`text-xs ${palette.sub} mt-2`}>
                          Чистая прибыль: <strong>{Math.round(sc.profit_per_unit).toLocaleString("ru-RU")} ₽</strong>{" "}
                          (рентабельность {sc.margin_percent.toFixed(1)}%)
                        </div>
                        <div className={`text-xs ${palette.sub} mt-1`}>
                          Точка безубыточности: {Math.round(sc.break_even_price).toLocaleString("ru-RU")} ₽
                        </div>
                        <div className={`text-xs ${palette.sub} mt-1`}>
                          Конкурентов в сегменте: {sc.competitors_in_segment}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Results Section — заполняется из result.breakdown */}
          {(() => {
            const bd = result?.breakdown;
            const fmt = (n: number | undefined | null) =>
              n === undefined || n === null ? "—" : `${Math.round(n).toLocaleString("ru-RU")} ₽`;
            const totalCostsPlusTax = bd
              ? bd.commission_amount + bd.logistics_cost + bd.storage_cost + bd.acquiring_cost +
                bd.ad_cost + bd.additional_cost + bd.tax_amount
              : null;
            const payoutAfterCommission = bd ? bd.price_final - bd.commission_amount : null;
            const payoutAfterCosts = bd
              ? bd.price_final - bd.commission_amount - bd.logistics_cost - bd.storage_cost -
                bd.acquiring_cost
              : null;
            return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 mt-4 md:mt-6">
          {/* Profit from Batch */}
          <div className="rounded-2xl p-4 md:p-5 bg-slate-50" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <h3 className="text-slate-800 font-semibold mb-4">Сводка по сделке</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Мои вложения
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Общая сумма ваших инвестиций в партию товара</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.cost_self_cost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Количество товаров
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Общее количество единиц товара в партии</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">1 шт</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Точка безубыточности
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Цена, ниже которой продажа уходит в ноль (с учётом всех расходов и налогов)</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.break_even_price)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Оборотные средства, ₽
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Финальная цена для покупателя после скидки и СПП</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.price_final)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Расходы + налоги
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Общая сумма всех расходов и налоговых отчислений</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(totalCostsPlusTax)}</span>
              </div>
              <div className="h-px bg-slate-200 my-2"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Выплата после комиссии
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Итоговая сумма, которую вы получите после вычета всех комиссий маркетплейса</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(payoutAfterCommission)}</span>
              </div>
            </div>
          </div>

          {/* Commercial Costs */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <h3 className="text-slate-800 font-semibold mb-4">Коммерческие расходы</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Средняя стоимость доставки
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Средняя стоимость доставки товара от склада до покупателя</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.logistics_cost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Стоимость хранения
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Общая стоимость хранения товара на складе</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.storage_cost)}</span>
              </div>
              <div className="h-px bg-slate-200 my-2"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Выплата после расходов
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Сумма после вычета коммерческих расходов (доставка и хранение)</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(payoutAfterCosts)}</span>
              </div>
            </div>
          </div>

          {/* Profit per Unit */}
          <div className="rounded-2xl p-4 md:p-5 bg-white" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <h3 className="text-slate-800 font-semibold mb-4">Прибыль с единицы товара</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Себестоимость
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Полная стоимость производства или закупки одной единицы товара</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.cost_self_cost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Расходы на рекламу
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Затраты на продвижение в расчете на одну единицу товара</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.ad_cost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Дополнительные расходы
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Прочие дополнительные расходы на единицу товара</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.additional_cost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Прибыль до налогообложения
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Прибыль с единицы товара до вычета налогов</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.profit_before_tax)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Налог
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Сумма налога согласно выбранной системе налогообложения</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.tax_amount)}</span>
              </div>
              <div className="h-px bg-slate-200 my-2"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  Прибыль после налогообложения
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info size={12} className="text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white max-w-xs">
                      <p>Чистая прибыль с единицы товара после вычета всех расходов и налогов</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
                <span className="text-sm font-medium text-slate-800">{fmt(bd?.profit_after_tax)}</span>
              </div>
            </div>
          </div>
        </div>
            );
          })()}
      </div>
    </div>
  );
}
