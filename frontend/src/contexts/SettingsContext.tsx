import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AppSettings } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { EMPTY_SETTINGS } from "@/services/normalize";
import { getSettings } from "@/services/settings";

interface SettingsContextValue {
  settings: AppSettings;
  loading: boolean;
  refresh: () => Promise<void>;
  replace: (settings: AppSettings) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<AppSettings>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSettings(await getSettings());
    } catch {
      setSettings(EMPTY_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setSettings(EMPTY_SETTINGS);
      return;
    }
    void refresh();
  }, [refresh, user]);

  const value = useMemo<SettingsContextValue>(() => ({
    settings,
    loading,
    refresh,
    replace: setSettings,
  }), [loading, refresh, settings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings deve ser usado dentro de SettingsProvider");
  return context;
}
