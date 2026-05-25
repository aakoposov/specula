import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  Filter,
  Loader2,
  Mail,
  RefreshCw,
  Settings as SettingsIcon,
  Trash2,
  TrendingDown,
  TrendingUp,
  Triangle,
  X,
} from "lucide-react";

import { api, ApiError } from "../lib/api";
import type {
  AlertItem,
  AlertRules,
  AlertSeverity,
  AlertType,
} from "../lib/api";

// ───────── вспомогательные ─────────

const TYPE_LABELS: Record<AlertType, string> = {
  price_drop: "Падение цены",
  price_rise: "Рост цены",
  our_below_q1: "Наша цена ниже Q1",
  our_above_q3: "Наша цена выше Q3",
  new_competitor: "Новый конкурент",
  monitor_error: "Ошибка мониторинга",
  test: "Тестовое",
};

const TYPE_ICONS: Record<AlertType, React.ComponentType<{ size?: number; className?: string }>> = {
  price_drop: TrendingDown,
  price_rise: TrendingUp,
  our_below_q1: Triangle,
  our_above_q3: Triangle,
  new_competitor: Bell,
  monitor_error: X,
  test: Bell,
};

const SEVERITY_STYLES: Record<AlertSeverity, { bar: string; chip: string; chipText: string }> = {
  info: { bar: "bg-indigo-500", chip: "bg-indigo-50", chipText: "text-indigo-700" },
  warning: { bar: "bg-amber-500", chip: "bg-amber-50", chipText: "text-amber-700" },
  critical: { bar: "bg-red-500", chip: "bg-red-50", chipText: "text-red-700" },
};

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

// ───────── страница ─────────

export function Notifications() {
  const [items, setItems] = useState<AlertItem[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterUnread, setFilterUnread] = useState(false);
  const [filterType, setFilterType] = useState<AlertType | "all">("all");

  const [rules, setRules] = useState<AlertRules | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rulesSaving, setRulesSaving] = useState(false);

  const [emailSending, setEmailSending] = useState(false);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  const [monitorRunning, setMonitorRunning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAlertsFeed({ limit: 200, onlyUnread: filterUnread });
      setItems(data.items);
      setUnread(data.unread);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось загрузить ленту");
    } finally {
      setLoading(false);
    }
  }, [filterUnread]);

  const loadRules = useCallback(async () => {
    try {
      const r = await api.getAlertRules();
      setRules(r);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const visibleItems = useMemo(() => {
    if (!items) return [];
    if (filterType === "all") return items;
    return items.filter((a) => a.type === filterType);
  }, [items, filterType]);

  const handleMarkRead = async (id: string) => {
    try {
      await api.markAlertRead(id);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Ошибка");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAlertsRead();
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Ошибка");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAlert(id);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Ошибка");
    }
  };

  const handleSendTestEmail = async () => {
    setEmailSending(true);
    setEmailNotice(null);
    try {
      const r = await api.sendTestEmail();
      setEmailNotice(
        r.ok
          ? `Тестовое письмо отправлено (режим: ${r.mode}).`
          : `Не удалось отправить: ${r.detail ?? "ошибка"}`,
      );
    } catch (err) {
      setEmailNotice(err instanceof ApiError ? err.message : "Ошибка");
    } finally {
      setEmailSending(false);
    }
  };

  const handleRunMonitor = async () => {
    setMonitorRunning(true);
    try {
      const stats = await api.runMonitorOnce();
      setEmailNotice(
        `Монитор: пользователей ${stats.users}, товаров ${stats.products}, ` +
          `алертов ${stats.alerts_fired}, ошибок ${stats.errors}.`,
      );
      await load();
    } catch (err) {
      setEmailNotice(err instanceof ApiError ? err.message : "Ошибка");
    } finally {
      setMonitorRunning(false);
    }
  };

  const handleSaveRules = async () => {
    if (!rules) return;
    setRulesSaving(true);
    try {
      const saved = await api.updateAlertRules(rules);
      setRules(saved);
      setRulesOpen(false);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Ошибка сохранения");
    } finally {
      setRulesSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ─── Header ─── */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-5 md:py-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800">Уведомления</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1">
                Лента событий по сохранённым товарам и e-mail-нотификации
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium">
                Непрочитанных: {unread}
              </span>
              <button
                onClick={load}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 flex items-center gap-2"
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                Обновить
              </button>
              <button
                onClick={() => setRulesOpen(true)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 flex items-center gap-2"
              >
                <SettingsIcon size={14} />
                Настройки
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3 md:px-6 py-5 md:py-8">
        {/* ─── Toolbar ─── */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-5">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={filterUnread}
                onChange={(e) => setFilterUnread(e.target.checked)}
              />
              Только непрочитанные
            </label>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Filter size={14} />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as AlertType | "all")}
                className="border border-slate-200 rounded-lg px-2 py-1 bg-white"
              >
                <option value="all">Все типы</option>
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleSendTestEmail}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 flex items-center gap-2"
              disabled={emailSending}
            >
              {emailSending ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
              Тестовое письмо
            </button>
            <button
              onClick={handleRunMonitor}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 flex items-center gap-2"
              disabled={monitorRunning}
            >
              {monitorRunning ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              Запустить монитор
            </button>
            <button
              onClick={handleMarkAllRead}
              className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm hover:bg-indigo-700 flex items-center gap-2"
            >
              <CheckCheck size={14} />
              Прочитать всё
            </button>
          </div>
        </div>

        {emailNotice && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm border border-emerald-200">
            {emailNotice}
          </div>
        )}

        {/* ─── List ─── */}
        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 mb-4">
            {error}
          </div>
        )}

        {loading && !items && (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-slate-200">
            <Loader2 className="inline-block animate-spin text-indigo-500" size={28} />
          </div>
        )}

        {items && visibleItems.length === 0 && !loading && (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-slate-200">
            <Bell className="inline-block text-slate-300 mb-3" size={36} />
            <p className="text-slate-500">Уведомлений пока нет</p>
            <p className="text-slate-400 text-sm mt-1">
              Они появятся, как только фоновый монитор обнаружит изменения в ваших товарах.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {visibleItems.map((a) => {
            const Icon = TYPE_ICONS[a.type] ?? Bell;
            const sev = SEVERITY_STYLES[a.severity] ?? SEVERITY_STYLES.info;
            return (
              <div
                key={a.id}
                className={`relative bg-white rounded-2xl p-4 md:p-5 shadow-sm border ${
                  a.is_read ? "border-slate-200" : "border-indigo-200"
                }`}
              >
                <span className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${sev.bar}`} />
                <div className="pl-3 flex items-start gap-3">
                  <div className={`flex-shrink-0 mt-1 ${sev.chipText}`}>
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${sev.chip} ${sev.chipText}`}>
                        {TYPE_LABELS[a.type] ?? a.type}
                      </span>
                      {!a.is_read && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                          Новое
                        </span>
                      )}
                      {a.email_sent && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 flex items-center gap-1">
                          <Mail size={11} />
                          e-mail отправлен
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{formatDate(a.created_at)}</span>
                      {a.product_name && (
                        <span className="text-xs text-slate-500">• {a.product_name}</span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-800 mb-1">{a.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{a.body}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!a.is_read && (
                      <button
                        onClick={() => handleMarkRead(a.id)}
                        title="Отметить прочитанным"
                        aria-label="Отметить прочитанным"
                        className="tap-target flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                      >
                        <CheckCheck size={18} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(a.id)}
                      title="Удалить"
                      aria-label="Удалить уведомление"
                      className="tap-target flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Rules modal ─── */}
      {rulesOpen && rules && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center sm:p-4 safe-top safe-bottom"
          onClick={() => setRulesOpen(false)}
        >
          <div
            className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto touch-scroll p-5 md:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">Настройки уведомлений</h2>
              <button
                onClick={() => setRulesOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-700">E-mail-уведомления</span>
                <input
                  type="checkbox"
                  checked={rules.email_enabled}
                  onChange={(e) => setRules({ ...rules, email_enabled: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>

              <label className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-700">Лента в личном кабинете</span>
                <input
                  type="checkbox"
                  checked={rules.in_app_enabled}
                  onChange={(e) => setRules({ ...rules, in_app_enabled: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>

              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Минимальное изменение медианы цены, %
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={50}
                  step={0.5}
                  value={rules.price_change_pct}
                  onChange={(e) =>
                    setRules({ ...rules, price_change_pct: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1">
                  Интервал между однотипными алертами, мин
                </label>
                <input
                  type="number"
                  min={5}
                  max={1440}
                  step={5}
                  value={rules.cooldown_minutes}
                  onChange={(e) =>
                    setRules({ ...rules, cooldown_minutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <p className="text-sm text-slate-700 mb-2">Включённые типы событий</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(TYPE_LABELS) as AlertType[])
                    .filter((t) => t !== "test")
                    .map((t) => (
                      <label key={t} className="flex items-center gap-2 text-sm text-slate-600">
                        <input
                          type="checkbox"
                          checked={rules.enabled_types.includes(t)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...rules.enabled_types, t]))
                              : rules.enabled_types.filter((x) => x !== t);
                            setRules({ ...rules, enabled_types: next });
                          }}
                        />
                        {TYPE_LABELS[t]}
                      </label>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-6">
              <button
                onClick={() => setRulesOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveRules}
                disabled={rulesSaving}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-2"
              >
                {rulesSaving && <Loader2 size={14} className="animate-spin" />}
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
