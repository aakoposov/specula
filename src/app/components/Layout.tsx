import { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router";
import {
  TrendingUp,
  Bell,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  HelpCircle,
  Home as HomeIcon,
  Package,
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { api, getToken } from "../lib/api";
import { useIsMobile } from "../lib/useMediaQuery";

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: number;
  exact?: boolean;
}

const baseNavItems: NavItem[] = [
  { path: "/dashboard", label: "Главная", icon: HomeIcon, exact: true },
  { path: "/dashboard/prediction", label: "Анализ и прогноз цены", icon: TrendingUp },
  { path: "/dashboard/products", label: "Мои товары", icon: Package },
  { path: "/dashboard/alerts", label: "Уведомления", icon: BellRing },
  { path: "/dashboard/knowledge", label: "База знаний", icon: BookOpen },
  { path: "/dashboard/news", label: "Новости", icon: Bell },
];

export function Layout() {
  // Desktop: свёрнутый/развёрнутый сайдбар. Mobile: открыт/закрыт drawer.
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [userName, setUserName] = useState("John Doe");
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const savedName = localStorage.getItem("userName");
    if (savedName) {
      setUserName(savedName);
    }
  }, []);

  // Периодический опрос счётчика непрочитанных уведомлений (для бейджа на пункте «Уведомления»).
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = async () => {
      if (!getToken()) return;
      try {
        const count = await api.getAlertsUnreadCount();
        if (!cancelled) setUnreadAlerts(count);
      } catch {
        /* ignore — пользователь мог разлогиниться или backend временно недоступен */
      }
    };

    void tick();
    timer = setInterval(tick, 60_000);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [location.pathname]);

  // Динамически дополняем элемент «Уведомления» бейджем непрочитанных.
  const navItems = baseNavItems.map((item) =>
    item.path === "/dashboard/alerts"
      ? { ...item, badge: unreadAlerts > 0 ? unreadAlerts : undefined }
      : item,
  );

  // Закрывать drawer при смене маршрута
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Блокировать скролл боди, когда открыт drawer
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const matchNav = (item: NavItem) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  // На мобильном сайдбар всегда "развёрнутый" внутри drawer.
  // useIsMobile реактивно отслеживает ресайз окна и поворот устройства;
  // прежняя версия читала matchMedia напрямую и не реагировала на
  // изменение ориентации без перезагрузки страницы.
  const isMobile = useIsMobile();
  const sidebarCollapsed = isMobile ? false : collapsed;

  return (
    <div
      className={`flex h-screen w-full overflow-hidden ${darkMode ? "dark" : ""}`}
      style={{ background: darkMode ? "#0f172a" : "#f4f6fa" }}
    >
      {/* ===== Backdrop для мобильного drawer ===== */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ===== Sidebar ===== */}
      <aside
        className={`
          flex flex-col h-full transition-all duration-300 ease-in-out flex-shrink-0
          fixed md:relative inset-y-0 left-0 z-40
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0
        `}
        style={{
          width: sidebarCollapsed ? 72 : 240,
          background: "linear-gradient(160deg, #1a1f36 0%, #0d1226 100%)",
          boxShadow: "2px 0 20px rgba(0,0,0,0.15)",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10 flex-shrink-0">
          <Logo className="w-9 h-9 flex-shrink-0" />
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-white font-semibold text-sm leading-tight">Specula</div>
              <div className="text-white/40 text-xs">Intelligence Platform</div>
            </div>
          )}
          {/* Close в drawer на мобильном */}
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden tap-target -mr-2 flex items-center justify-center text-white/60 hover:text-white"
            aria-label="Закрыть меню"
          >
            <X size={22} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto touch-scroll">
          {!sidebarCollapsed && (
            <div className="px-2 pb-1 text-white/30 text-xs uppercase tracking-wider">Главное меню</div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = matchNav(item);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className="flex items-center gap-3 px-3 py-3 md:py-2.5 rounded-xl transition-all duration-150 relative group"
                style={{
                  background: isActive ? "rgba(99,102,241,0.2)" : "transparent",
                  color: isActive ? "#a5b4fc" : "rgba(255,255,255,0.55)",
                }}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                    style={{ background: "#818cf8" }}
                  />
                )}
                <Icon size={18} className="flex-shrink-0" />
                {!sidebarCollapsed && <span className="text-sm flex-1">{item.label}</span>}
                {!sidebarCollapsed && item.badge && (
                  <span
                    className="text-xs px-1.5 py-0.5 rounded-full text-white"
                    style={{ background: "#ef4444", fontSize: "10px" }}
                  >
                    {item.badge}
                  </span>
                )}
                {sidebarCollapsed && item.badge && (
                  <span
                    className="absolute top-1 right-1 w-2 h-2 rounded-full"
                    style={{ background: "#ef4444" }}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="flex-shrink-0 border-t border-white/10 p-3 space-y-1 safe-bottom">
          <button
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all"
            style={{ color: "rgba(255,255,255,0.45)" }}
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            {!sidebarCollapsed && <span className="text-sm">{darkMode ? "Light Mode" : "Dark Mode"}</span>}
          </button>
          <button
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all hover:bg-white/5"
            style={{
              color: location.pathname.startsWith("/dashboard/help")
                ? "#a5b4fc"
                : "rgba(255,255,255,0.45)",
              background: location.pathname.startsWith("/dashboard/help")
                ? "rgba(99,102,241,0.2)"
                : "transparent",
            }}
            onClick={() => navigate("/dashboard/help")}
          >
            <HelpCircle size={18} />
            {!sidebarCollapsed && <span className="text-sm">Помощь и поддержка</span>}
          </button>

          <button
            onClick={() => navigate("/dashboard/profile")}
            className="flex items-center gap-3 px-3 py-2.5 mt-2 rounded-xl w-full text-left hover:bg-white/10 transition-colors"
            style={{
              background: location.pathname.startsWith("/dashboard/profile")
                ? "rgba(99,102,241,0.25)"
                : "rgba(255,255,255,0.05)",
            }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 text-white"
              style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
            >
              {getInitials(userName)}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-white text-xs font-medium truncate">{userName}</div>
                <div className="text-white/30 text-xs truncate">Профиль</div>
              </div>
            )}
          </button>
        </div>

        {/* Collapse toggle — только на desktop */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex absolute top-16 -right-4 w-9 h-9 rounded-full items-center justify-center text-white shadow-lg z-30 hover:scale-110 transition-transform"
          style={{ background: "#6366f1" }}
          title={collapsed ? "Развернуть меню" : "Свернуть меню"}
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </aside>

      {/* ===== Main ===== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header — отображается только на мобильных, чтобы дать место
           кнопке-«гамбургеру»; на десктопе у каждой страницы есть
           собственная шапка с заголовком, и дополнительная общая шапка
           создавала бы дублирование названия раздела. */}
        <header
          className="md:hidden flex-shrink-0 flex items-center gap-3 px-4 py-3 border-b bg-white safe-top"
          style={{ borderColor: darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)" }}
        >
          <button
            className="tap-target -ml-2 flex items-center justify-center text-slate-700"
            onClick={() => setMobileOpen(true)}
            aria-label="Открыть меню"
          >
            <Menu size={24} />
          </button>
        </header>

        {/* Page Content */}
        <main
          className="flex-1 overflow-y-auto touch-scroll"
          style={{ background: darkMode ? "#0f172a" : "#f4f6fa" }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
