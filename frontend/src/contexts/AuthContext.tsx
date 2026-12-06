import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Role, User } from "@/types";
import { onApiEvent } from "@/services/api";
import { currentUser, login as loginRequest, logout as logoutRequest } from "@/services/auth";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const me = await currentUser();
    setUser(me);
  }, []);

  useEffect(() => {
    let active = true;
    currentUser()
      .then((me) => {
        if (active) setUser(me);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep the server session warm so idle use does not expire mid-shift.
  useEffect(() => {
    if (!user) return;
    const tick = () => {
      void currentUser().then((me) => {
        if (me) setUser(me);
      });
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
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    login,
    logout,
    refresh,
    hasRole: (...roles) => (user ? roles.includes(user.role) : false),
  }), [loading, login, logout, refresh, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return context;
}
