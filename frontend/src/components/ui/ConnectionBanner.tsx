import { WifiOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useConnection } from "@/contexts/ConnectionContext";

export function ConnectionBanner() {
  const { offline } = useConnection();
  const { loading } = useAuth();
  if (!offline || loading) return null;
  return (
    <div className="no-print sticky top-0 z-50 flex items-center justify-center gap-2 bg-status-red px-4 py-2 text-center text-sm font-semibold text-white" role="alert">
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      Sem ligação ao servidor. Verifique a ligação e tente novamente.
    </div>
  );
}
