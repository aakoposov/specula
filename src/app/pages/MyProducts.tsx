import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Plus,
  Package,
  Trash2,
  TrendingUp,
  Loader2,
  AlertCircle,
  ShoppingBag,
  Calendar,
} from "lucide-react";

import { api, ApiError } from "../lib/api";
import type { SavedProduct, SavedProductIn } from "../lib/api";

const EMPTY_FORM: SavedProductIn = {
  name: "",
  marketplace: "wildberries",
  category: null,
  cost_self_cost: 0,
  price_per_unit: 0,
  discount_percent: 0,
  spp_percent: 0,
  warehouse: "Коледино",
  width: null,
  height: null,
  length: null,
  monthly_storage_cost: null,
  delivery_cost: null,
  ad_cost: 0,
  additional_cost: 0,
  tax_system: "УСН 6%",
  scheme: "FBO",
};

export function MyProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<SavedProduct[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<SavedProductIn>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listProducts();
      setProducts(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось загрузить товары");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await api.createProduct(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Не удалось сохранить товар");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Удалить товар «${name}»?`)) return;
    try {
      await api.deleteProduct(id);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Не удалось удалить");
    }
  };

  const handleAnalyze = (p: SavedProduct) => {
    // Сохраняем выбранный товар в sessionStorage — PricePrediction подхватит
    sessionStorage.setItem("prefilled_product", JSON.stringify(p));
    navigate("/dashboard/prediction");
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Мои товары</h2>
          <p className="text-xs text-slate-500 mt-1">
            Сохранённые карточки товаров — быстрый запуск анализа без повторного ввода данных
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors tap-target w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          Новый товар
        </button>
      </div>

      {/* Ошибка */}
      {error && (
        <div className="rounded-2xl p-4 bg-red-50 border border-red-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
          <span className="text-sm text-red-700">{error}</span>
        </div>
      )}

      {/* Форма нового товара */}
      {showForm && (
        <div
          className="rounded-2xl p-4 md:p-6 bg-white"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
        >
          <h3 className="font-semibold text-slate-800 mb-4">Добавить товар</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">Название товара</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Носки чёрные мужские 2 пары"
                  required
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Маркетплейс</label>
                <select
                  value={form.marketplace}
                  onChange={(e) => setForm({ ...form, marketplace: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="wildberries">Wildberries</option>
                  <option value="yandex_market">Яндекс Маркет</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Категория (опц.)</label>
                <input
                  value={form.category ?? ""}
                  onChange={(e) => setForm({ ...form, category: e.target.value || null })}
                  placeholder="Белье"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Схема работы</label>
                <select
                  value={form.scheme}
                  onChange={(e) => setForm({ ...form, scheme: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option>FBO</option>
                  <option>FBS</option>
                  <option>DBS</option>
                  <option>Экспресс</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Себестоимость, р.</label>
                <input
                  type="number"
                  value={form.cost_self_cost || ""}
                  onChange={(e) => setForm({ ...form, cost_self_cost: +e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Цена без скидки, р.</label>
                <input
                  type="number"
                  value={form.price_per_unit || ""}
                  onChange={(e) => setForm({ ...form, price_per_unit: +e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Налог</label>
                <select
                  value={form.tax_system}
                  onChange={(e) => setForm({ ...form, tax_system: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option>УСН 1%</option>
                  <option>УСН 6%</option>
                  <option>УСН 7%</option>
                  <option>УСН 15%</option>
                  <option>ОСНО 20%</option>
                </select>
              </div>
              {form.scheme === "FBO" && (
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Склад</label>
                  <input
                    value={form.warehouse ?? ""}
                    onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
                    placeholder="Коледино"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {saving ? "Сохраняем…" : "Сохранить товар"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors text-sm"
              >
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Список товаров */}
      {loading ? (
        <div className="p-12 text-center text-slate-500">
          <Loader2 className="inline w-5 h-5 animate-spin mr-2" />
          Загружаем список товаров…
        </div>
      ) : !products || products.length === 0 ? (
        <div
          className="rounded-2xl p-6 md:p-12 flex flex-col items-center justify-center text-center bg-white"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
        >
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
            <Package className="w-8 h-8 text-indigo-600" />
          </div>
          <h3 className="text-slate-800 font-semibold mb-2">У вас пока нет сохранённых товаров</h3>
          <p className="text-slate-500 text-sm max-w-md">
            Сохраните параметры товара один раз — и потом сможете быстро запускать анализ без повторного ввода
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Добавить первый товар
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl p-4 md:p-5 bg-white hover:shadow-lg transition-shadow"
              style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                  <Package className="w-5 h-5 text-indigo-600" />
                </div>
                <button
                  onClick={() => handleDelete(p.id, p.name)}
                  className="text-slate-400 hover:text-red-600 transition-colors"
                  title="Удалить"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <h4 className="font-semibold text-slate-800 mb-2 line-clamp-2 min-h-[2.5rem]">{p.name}</h4>
              <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {p.marketplace === "wildberries" ? "Wildberries" : "Яндекс Маркет"}
                    {p.category ? ` · ${p.category}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Схема:</span>
                  <span className="font-medium text-slate-700">{p.scheme}</span>
                  {p.warehouse && (
                    <span className="text-slate-500 text-xs">({p.warehouse})</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Себестоимость / цена:</span>
                  <span className="font-medium text-slate-700">
                    {p.cost_self_cost} / {p.price_per_unit} р.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500">{formatDate(p.created_at)}</span>
                </div>
              </div>
              <button
                onClick={() => handleAnalyze(p)}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-50 text-indigo-700 font-medium hover:bg-indigo-100 transition-colors text-sm"
              >
                <TrendingUp className="w-4 h-4" />
                Проанализировать
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
