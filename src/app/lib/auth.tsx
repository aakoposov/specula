/**
 * AuthProvider — React-контекст для хранения токена и email пользователя.
 *
 * Использование:
 *   1. Оборачиваем корень приложения в <AuthProvider>.
 *   2. В компонентах: const { email, login, logout } = useAuth();
 *   3. Для защиты роутов: <RequireAuth><Dashboard /></RequireAuth>
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";

import { api, clearToken, getEmail, getToken, setToken } from "./api";

interface AuthContextValue {
  email: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(getEmail());
  const [isLoading, setIsLoading] = useState<boolean>(!!getToken());

  // При старте приложения, если есть токен — проверяем его через /me
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .me()
      .then((data) => {
        setEmail(data.email);
      })
      .catch(() => {
        clearToken();
        setEmail(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const resp = await api.login(email, password);
    setToken(resp.access_token, resp.email);
    setEmail(resp.email);
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const resp = await api.register(email, password);
    setToken(resp.access_token, resp.email);
    setEmail(resp.email);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setEmail(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      email,
      isAuthenticated: !!email,
      isLoading,
      login,
      register,
      logout,
    }),
    [email, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

/**
 * RequireAuth — оборачивает защищённый роут. Если пользователь не залогинен,
 * редиректит на /login и запоминает, куда он пытался попасть.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen text-slate-500">
        Проверка сессии…
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}
