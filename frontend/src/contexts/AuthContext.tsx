import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Role, User } from "@/types";
import { onApiEvent } from "@/services/api";
import { currentUser, login as loginRequest, logout as logoutRequest } from "@/services/auth";
import { isNetworkError } from "@/utils/errors";
import axios from "axios";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  bootMessage: string;
  bootFailed: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  retryBoot: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOT_ATTEMPTS = 8;
const BOOT_RETRY_MS = 2000;

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function shouldRetryBoot(error: unknown) {
  if (isNetworkError(error)) return true;
  return axios.isAxiosError(error) && (error.response?.status ?? 0) >= 502;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [bootMessage, setBootMessage] = useState("A carregar...");
  const [bootFailed, setBootFailed] = useState(false);

  const refresh = useCallback(async () => {
    const me = await currentUser();
    setUser(me);
  }, []);

  const boot = useCallback(async (isActive: () => boolean) => {
    setLoading(true);
    setBootFailed(false);
    setBootMessage("A carregar...");
    const slowTimer = window.setTimeout(() => {
      if (isActive()) setBootMessage("O servidor está a iniciar. Pode demorar cerca de um minuto.");
    }, 2500);

    try {
      for (let attempt = 1; attempt <= BOOT_ATTEMPTS; attempt += 1) {
        try {
          const me = await currentUser();
          if (!isActive()) return;
          setUser(me);
          setBootFailed(false);
          return;
        } catch (error) {
          if (!isActive()) return;
          if (!shouldRetryBoot(error) || attempt === BOOT_ATTEMPTS) {
            setUser(null);
            setBootFailed(shouldRetryBoot(error));
            return;
          }
          setBootMessage("O servidor está a iniciar. Pode demorar cerca de um minuto.");
          await wait(BOOT_RETRY_MS);
        }
      }
    } finally {
      window.clearTimeout(slowTimer);
      if (isActive()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void boot(() => active);
    return () => {
      active = false;
    };
  }, [boot]);

  // Keep the server session warm so idle use does not expire mid-shift.
  useEffect(() => {
    if (!user) return;
    const tick = () => {
      void currentUser()
        .then((me) => {
          if (me) setUser(me);
        })
        .catch(() => undefined);
    };
    const id = window.setInterval(tick, 4 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user]);

  useEffect(() => onApiEvent((event) => {
    if (event === "unauthorized") {
      setUser(null);
      if (!window.location.pathname.startsWith("/login")) navigate("/login", { replace: true });
    }
  }), [navigate]);

  const login = useCallback(async (username: string, password: string) => {
    const me = await loginRequest(username, password);
    setUser(me);
    setBootFailed(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const retryBoot = useCallback(async () => {
    await boot(() => true);
  }, [boot]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    bootMessage,
    bootFailed,
    login,
    logout,
    refresh,
    retryBoot,
    hasRole: (...roles) => (user ? roles.includes(user.role) : false),
  }), [bootFailed, bootMessage, loading, login, logout, refresh, retryBoot, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return context;
}
