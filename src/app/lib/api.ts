/**
 * Тонкая обёртка над fetch для общения с FastAPI-бэкендом.
 *
 * Базовый URL пустой — используется Vite proxy (см. vite.config.ts),
 * так что все запросы идут на /api/... и браузер не знает,
 * что в dev это ходит на localhost:8000.
 *
 * Токен авторизации (если пользователь залогинен) хранится в localStorage
 * и автоматически добавляется в заголовок Authorization: Bearer ...
 */

export type Marketplace = "wildberries" | "yandex_market";

// ───────── Типы ответов (совпадают с Pydantic-схемами бэкенда) ─────────

export interface CompetitorProduct {
  position: number;
  marketplace: string;
  name: string;
  seller: string | null;
  price: number;
  old_price: number | null;
  discount_percent: number | null;
  rating: number | null;
  reviews: number | null;
  url: string | null;
}

export interface BasicStats {
  min: number;
  max: number;
  avg: number;
  median: number;
  q1: number;
  q3: number;
  count: number;
}

export interface PriceSegment {
  name: string;
  min_price: number;
  max_price: number;
  count: number;
  share_percent: number;
}

export interface CompetitorsResponse {
  query: string;
  marketplace: string;
  products: CompetitorProduct[];
  stats: BasicStats;
  segments: PriceSegment[];
  is_demo?: boolean;
  demo_reason?: "antibot" | "parse_error" | "empty_parse" | null;
}

export interface UnitEconomicsRequest {
  cost_self_cost: number;
  price_per_unit: number;
  discount_percent: number;
  spp_percent: number;
  warehouse?: string | null;
  width?: number | null;
  height?: number | null;
  length?: number | null;
  monthly_storage_cost?: number | null;
  delivery_cost?: number | null;
  ad_cost: number;
  additional_cost: number;
  tax_system: string;
  scheme: "FBS" | "FBO" | "DBS" | "Экспресс";
}

export interface Scenario {
  name: string;
  price: number;
  profit_per_unit: number;
  margin_percent: number;
  break_even_price: number;
  competitors_in_segment: number;
  expected_demand: string;
}

export interface EconomicsBreakdown {
  price: number;
  price_final: number;
  commission_pct: number;
  commission_amount: number;
  logistics_cost: number;
  storage_cost: number;
  acquiring_cost: number;
  ad_cost: number;
  additional_cost: number;
  cost_self_cost: number;
  profit_before_tax: number;
  tax_pct: number;
  tax_amount: number;
  profit_after_tax: number;
  margin_percent: number;
  break_even_price: number;
}

export interface MLMetrics {
  algorithm: string;
  r2: number;
  mae: number;
  n_train: number;
  features: string[];
  market_prediction: number;
}

export interface PriceRecommendResponse {
  recommended_price: number;
  competitive_range: [number, number];
  scenarios: Scenario[];
  competitiveness_index: number;
  reasoning: string;
  breakdown: EconomicsBreakdown;
  ml: MLMetrics | null;
  competitors: CompetitorsResponse;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  email: string;
}

export interface UserInfo {
  email: string;
  created_at: string | null;
}

export interface SavedProductIn {
  name: string;
  marketplace: string;
  category?: string | null;
  cost_self_cost: number;
  price_per_unit: number;
  discount_percent: number;
  spp_percent: number;
  warehouse?: string | null;
  width?: number | null;
  height?: number | null;
  length?: number | null;
  monthly_storage_cost?: number | null;
  delivery_cost?: number | null;
  ad_cost: number;
  additional_cost: number;
  tax_system: string;
  scheme: string;
}

export interface SavedProduct extends SavedProductIn {
  id: string;
  created_at: string;
}

// ───────── Alerts ─────────

export type AlertType =
  | "price_drop"
  | "price_rise"
  | "our_below_q1"
  | "our_above_q3"
  | "new_competitor"
  | "monitor_error"
  | "test";

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertItem {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  body: string;
  created_at: string;
  product_id: string | null;
  product_name: string | null;
  payload: Record<string, unknown> | null;
  is_read: boolean;
  email_sent: boolean;
}

export interface AlertFeedResponse {
  items: AlertItem[];
  total: number;
  unread: number;
}

export interface AlertRules {
  email_enabled: boolean;
  in_app_enabled: boolean;
  price_change_pct: number;
  cooldown_minutes: number;
  enabled_types: AlertType[];
}

export interface FireEventRequest {
  type: AlertType;
  severity?: AlertSeverity;
  title: string;
  body: string;
  product_id?: string | null;
  payload?: Record<string, unknown> | null;
}

// ───────── Управление токеном ─────────

const TOKEN_KEY = "diplom_auth_token";
const EMAIL_KEY = "diplom_auth_email";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string, email: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EMAIL_KEY, email);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

export function getEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}

// ───────── Базовый fetch ─────────

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err?.detail) detail = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail);
  }

  return res.json() as Promise<T>;
}

// ───────── Публичные эндпоинты ─────────

export const api = {
  async health(): Promise<{ status: string; app: string }> {
    return request("/api/health");
  },

  async login(email: string, password: string): Promise<TokenResponse> {
    return request<TokenResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
  },

  async register(email: string, password: string): Promise<TokenResponse> {
    return request<TokenResponse>("/api/auth/register", {
      method: "POST",
      body: { email, password },
    });
  },

  async me(): Promise<UserInfo> {
    return request<UserInfo>("/api/auth/me", { auth: true });
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await request("/api/auth/change-password", {
      method: "POST",
      auth: true,
      body: { old_password: oldPassword, new_password: newPassword },
    });
  },

  async listProducts(): Promise<SavedProduct[]> {
    return request<SavedProduct[]>("/api/products", { auth: true });
  },

  async createProduct(p: SavedProductIn): Promise<SavedProduct> {
    return request<SavedProduct>("/api/products", {
      method: "POST",
      auth: true,
      body: p,
    });
  },

  async updateProduct(id: string, p: SavedProductIn): Promise<SavedProduct> {
    return request<SavedProduct>(`/api/products/${id}`, {
      method: "PUT",
      auth: true,
      body: p,
    });
  },

  async deleteProduct(id: string): Promise<void> {
    await request(`/api/products/${id}`, { method: "DELETE", auth: true });
  },

  async searchCompetitors(
    query: string,
    marketplace: Marketplace,
  ): Promise<CompetitorsResponse> {
    return request<CompetitorsResponse>("/api/competitors/search", {
      method: "POST",
      body: { query, marketplace },
    });
  },

  async recommendPrice(
    query: string,
    marketplace: Marketplace,
    category: string | null,
    economics: UnitEconomicsRequest,
    competitors?: CompetitorsResponse | null,
  ): Promise<PriceRecommendResponse> {
    return request<PriceRecommendResponse>("/api/price/recommend", {
      method: "POST",
      body: { query, marketplace, category, economics, competitors: competitors ?? null },
    });
  },

  // ───────── Alerts ─────────

  async getAlertsFeed(opts: {
    limit?: number;
    offset?: number;
    onlyUnread?: boolean;
  } = {}): Promise<AlertFeedResponse> {
    const qs = new URLSearchParams();
    qs.set("limit", String(opts.limit ?? 100));
    qs.set("offset", String(opts.offset ?? 0));
    qs.set("only_unread", String(Boolean(opts.onlyUnread)));
    return request<AlertFeedResponse>(`/api/alerts/feed?${qs.toString()}`, { auth: true });
  },

  async getAlertsUnreadCount(): Promise<number> {
    const r = await request<{ unread: number }>("/api/alerts/unread-count", { auth: true });
    return r.unread;
  },

  async markAlertRead(alertId: string): Promise<void> {
    await request("/api/alerts/read", {
      method: "POST",
      auth: true,
      body: { alert_id: alertId },
    });
  },

  async markAllAlertsRead(): Promise<{ changed: number }> {
    return request<{ changed: number }>("/api/alerts/read-all", {
      method: "POST",
      auth: true,
    });
  },

  async deleteAlert(alertId: string): Promise<void> {
    await request(`/api/alerts/${alertId}`, { method: "DELETE", auth: true });
  },

  async getAlertRules(): Promise<AlertRules> {
    return request<AlertRules>("/api/alerts/rules", { auth: true });
  },

  async updateAlertRules(rules: AlertRules): Promise<AlertRules> {
    return request<AlertRules>("/api/alerts/rules", {
      method: "PUT",
      auth: true,
      body: rules,
    });
  },

  async fireAlert(req: FireEventRequest): Promise<AlertItem | null> {
    return request<AlertItem | null>("/api/alerts/fire", {
      method: "POST",
      auth: true,
      body: req,
    });
  },

  async sendTestEmail(): Promise<{ ok: boolean; mode: string; detail: string | null }> {
    return request("/api/alerts/test-email", {
      method: "POST",
      auth: true,
      body: {},
    });
  },

  async runMonitorOnce(): Promise<{
    users: number;
    products: number;
    alerts_fired: number;
    errors: number;
  }> {
    return request("/api/alerts/monitor/run", {
      method: "POST",
      auth: true,
      body: {},
    });
  },

  async downloadPdfReport(
    payload: PriceRecommendResponse,
    query: string,
    category: string | null,
  ): Promise<void> {
    const res = await fetch("/api/reports/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload, query, category }),
    });
    if (!res.ok) {
      throw new ApiError(res.status, `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `specula_report_${query.slice(0, 30).replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};

export { ApiError };
