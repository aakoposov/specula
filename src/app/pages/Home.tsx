import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  Sparkles,
  TrendingUp,
  Lightbulb,
  BookOpen,
  ArrowRight,
  Bell,
  Package,
  Search,
} from "lucide-react";

import { api } from "../lib/api";
import type { SavedProduct } from "../lib/api";
import { useAuth } from "../lib/auth";
import { GLOSSARY, ARTICLES } from "../data/knowledge";

export function Home() {
  const navigate = useNavigate();
  const { email } = useAuth();
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [quickQuery, setQuickQuery] = useState("");

  useEffect(() => {
    api
      .listProducts()
      .then((p) => setProducts(p.slice(0, 4)))
      .catch(() => setProducts([]));
  }, []);

  // Выбираем «совет дня» детерминированно по текущей дате
  const tipOfTheDay = useMemo(() => {
    const day = new Date().getDate();
    return GLOSSARY[day % GLOSSARY.length];
  }, []);

  const featuredArticle = useMemo(() => {
    const day = new Date().getDate();
    return ARTICLES[day % ARTICLES.length];
  }, []);

  // Имя пользователя берётся из профиля (localStorage "userName" — единый
  // источник, синхронизированный с боковой панелью Layout). Если оно
  // не задано — фолбэк на префикс e-mail, и только потом — «Пользователь».
  const userName = useMemo(() => {
    const savedName = typeof window !== "undefined"
      ? localStorage.getItem("userName")
      : null;
    if (savedName && savedName.trim()) return savedName.trim();
    if (email) return email.split("@")[0];
    return "Пользователь";
  }, [email]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 6) return "Доброй ночи";
    if (h < 12) return "Доброе утро";
    if (h < 18) return "Добрый день";
    return "Добрый вечер";
  })();

  const handleQuickAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    sessionStorage.setItem(
      "prefilled_product",
      JSON.stringify({ name: quickQuery.trim(), marketplace: "wildberries" }),
    );
    navigate("/dashboard/prediction");
  };

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6 max-w-6xl mx-auto">
      {/* Приветствие */}
      <div
        className="rounded-2xl p-5 md:p-8 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white"
        style={{ boxShadow: "0 10px 40px rgba(99,102,241,0.3)" }}
      >
        <h2 className="text-xl md:text-2xl font-bold mb-1">
          {greeting}, {userName}!
        </h2>
        <p className="text-white/85 text-xs md:text-sm mb-4 md:mb-6">
          Что сегодня будем анализировать? Введите название товара и запустите быстрый анализ рынка.
        </p>
        <form onSubmit={handleQuickAnalyze} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60" />
            <input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Например: iPhone 14 128GB"
              className="w-full pl-11 pr-4 py-3 rounded-lg bg-white/15 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:bg-white/20"
            />
          </div>
          <button
            type="submit"
            disabled={!quickQuery.trim()}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-indigo-700 font-semibold hover:bg-white/90 transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            Проанализировать
          </button>
        </form>
      </div>

      {/* Быстрые действия */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        <QuickCard
          icon={<TrendingUp className="w-6 h-6" />}
          color="indigo"
          title="Анализ и прогноз"
          description="Спарсить рынок, получить рекомендованную цену, посчитать прибыль"
          onClick={() => navigate("/dashboard/prediction")}
        />
        <QuickCard
          icon={<Package className="w-6 h-6" />}
          color="emerald"
          title="Мои товары"
          description="Сохранённые карточки товаров — быстрый запуск анализа"
          onClick={() => navigate("/dashboard/products")}
        />
        <QuickCard
          icon={<BookOpen className="w-6 h-6" />}
          color="amber"
          title="База знаний"
          description="Термины, чек-листы и статьи для селлеров маркетплейсов"
          onClick={() => navigate("/dashboard/knowledge")}
        />
      </div>

      {/* Мои товары (последние) */}
      {products.length > 0 && (
        <div
          className="rounded-2xl p-4 md:p-6 bg-white"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
        >
          <div className="flex items-center justify-between mb-3 md:mb-4 gap-2">
            <h3 className="font-semibold text-slate-800 text-sm md:text-base">Ваши сохранённые товары</h3>
            <button
              onClick={() => navigate("/dashboard/products")}
              className="text-xs text-indigo-600 font-medium hover:text-indigo-700 flex items-center gap-1"
            >
              Все товары
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {products.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  sessionStorage.setItem("prefilled_product", JSON.stringify(p));
                  navigate("/dashboard/prediction");
                }}
                className="text-left p-3 md:p-4 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors tap-target"
              >
                <Package className="w-5 h-5 text-indigo-500 mb-2" />
                <div className="font-medium text-sm text-slate-800 line-clamp-2 mb-1">{p.name}</div>
                <div className="text-xs text-slate-500">
                  {p.marketplace === "wildberries" ? "Wildberries" : "Яндекс Маркет"} · {p.scheme}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Совет дня + Статья дня */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        <div
          className="rounded-2xl p-4 md:p-6 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200"
        >
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-amber-900">Термин дня</h3>
          </div>
          <h4 className="font-semibold text-slate-800 mb-2">{tipOfTheDay.term}</h4>
          <p className="text-sm text-slate-700 leading-relaxed line-clamp-4">{tipOfTheDay.full}</p>
          <button
            onClick={() => navigate("/dashboard/knowledge")}
            className="mt-4 text-xs text-amber-700 font-medium hover:text-amber-800 flex items-center gap-1"
          >
            Все термины
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div
          className="rounded-2xl p-4 md:p-6 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200"
        >
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <h3 className="font-semibold text-emerald-900">Статья дня</h3>
          </div>
          <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 mb-2">
            {featuredArticle.category}
          </span>
          <h4 className="font-semibold text-slate-800 mb-2">{featuredArticle.title}</h4>
          <p className="text-sm text-slate-700 leading-relaxed line-clamp-3">{featuredArticle.excerpt}</p>
          <button
            onClick={() => navigate("/dashboard/knowledge")}
            className="mt-4 text-xs text-emerald-700 font-medium hover:text-emerald-800 flex items-center gap-1"
          >
            Читать все статьи
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Ссылка на новости */}
      <div
        className="rounded-2xl p-4 md:p-5 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <Bell className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-800">Новости рынка</h3>
            <p className="text-xs text-slate-500">
              Что нового в мире маркетплейсов и e-commerce
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate("/dashboard/news")}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors text-sm tap-target w-full sm:w-auto"
        >
          Открыть
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

function QuickCard({
  icon,
  color,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  color: "indigo" | "emerald" | "amber";
  title: string;
  description: string;
  onClick: () => void;
}) {
  const colorMap = {
    indigo: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-100" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100" },
    amber: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100" },
  };
  const c = colorMap[color];
  return (
    <button
      onClick={onClick}
      className="text-left rounded-2xl p-4 md:p-5 bg-white hover:shadow-md transition-shadow group tap-target"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
    >
      <div className={`w-11 h-11 md:w-12 md:h-12 rounded-xl ${c.bg} ${c.text} flex items-center justify-center mb-2 md:mb-3`}>
        {icon}
      </div>
      <h3 className="font-semibold text-slate-800 mb-1 text-sm md:text-base">{title}</h3>
      <p className="text-xs text-slate-500 leading-relaxed mb-2 md:mb-3">{description}</p>
      <div className={`flex items-center gap-1 text-xs font-medium ${c.text} group-hover:gap-2 transition-all`}>
        Открыть
        <ArrowRight className="w-3 h-3" />
      </div>
    </button>
  );
}
