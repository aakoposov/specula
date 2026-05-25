import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  User,
  Mail,
  Calendar,
  Lock,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Shield,
} from "lucide-react";

import { api, ApiError } from "../lib/api";
import type { UserInfo } from "../lib/api";
import { useAuth } from "../lib/auth";

export function Profile() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [info, setInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .me()
      .then((d) => setInfo(d))
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const initials = info?.email ? info.email.slice(0, 2).toUpperCase() : "??";

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(false);
    if (newPassword !== confirmPassword) {
      setPwError("Новые пароли не совпадают");
      return;
    }
    if (newPassword.length < 6) {
      setPwError("Новый пароль должен быть не короче 6 символов");
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(oldPassword, newPassword);
      setPwSuccess(true);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : "Не удалось сменить пароль");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="p-6 text-slate-500">
        <Loader2 className="inline w-4 h-4 animate-spin mr-2" />
        Загружаем профиль…
      </div>
    );
  }

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6 max-w-4xl mx-auto">
      {/* Шапка с аватаркой */}
      <div
        className="rounded-2xl p-5 md:p-8 bg-gradient-to-br from-indigo-600 to-purple-600 text-white"
        style={{ boxShadow: "0 10px 40px rgba(99,102,241,0.25)" }}
      >
        <div className="flex items-center gap-4 md:gap-5">
          <div className="w-14 h-14 md:w-20 md:h-20 rounded-2xl bg-white/20 flex items-center justify-center text-xl md:text-3xl font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg md:text-2xl font-bold truncate">{info?.email ?? "—"}</h2>
            <p className="text-white/80 text-xs md:text-sm mt-1">Аккаунт Specula</p>
          </div>
        </div>
      </div>

      {/* Информация об аккаунте */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">Информация об аккаунте</h3>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <Mail className="w-4 h-4 text-slate-400" />
            <div className="text-xs text-slate-500">Электронная почта</div>
            <div className="ml-auto text-sm font-medium text-slate-800">{info?.email ?? "—"}</div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div className="text-xs text-slate-500">Дата регистрации</div>
            <div className="ml-auto text-sm font-medium text-slate-800">
              {formatDate(info?.created_at)}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <Shield className="w-4 h-4 text-slate-400" />
            <div className="text-xs text-slate-500">Статус</div>
            <div className="ml-auto text-sm font-medium text-green-700">Активен</div>
          </div>
        </div>
      </div>

      {/* Смена пароля */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">Смена пароля</h3>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm text-slate-600 mb-1">Текущий пароль</label>
            <input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Новый пароль</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Повторите новый пароль</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
            />
          </div>

          {pwError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <span className="text-xs text-red-700">{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
              <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span className="text-xs text-green-700">Пароль успешно изменён</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {saving ? "Сохраняем…" : "Сменить пароль"}
          </button>
        </form>
      </div>

      {/* Выход */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Выйти из аккаунта</h3>
            <p className="text-xs text-slate-500 mt-1">Завершить текущую сессию</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border-2 border-red-200 text-red-600 font-medium hover:bg-red-50 transition-colors tap-target w-full sm:w-auto"
          >
            <LogOut className="w-4 h-4" />
            Выйти
          </button>
        </div>
      </div>
    </div>
  );
}
