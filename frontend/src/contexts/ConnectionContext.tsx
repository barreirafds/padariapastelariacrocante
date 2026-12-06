import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onApiEvent } from "@/services/api";

interface ConnectionContextValue {
  offline: boolean;
  clear: () => void;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => onApiEvent((event) => {
    if (event === "offline") setOffline(true);
    if (event === "online") setOffline(false);
  }), []);

  const value = useMemo(() => ({ offline, clear: () => setOffline(false) }), [offline]);
  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (!context) throw new Error("useConnection deve ser usado dentro de ConnectionProvider");
  return context;
}
