import { CircleCheck, CircleX, Info, X } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";

const toneClass = {
  success: "border-status-green/30 bg-white",
  error: "border-status-red/30 bg-white",
  info: "border-line bg-white",
};

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-3" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-3 py-3 shadow-lg ${toneClass[toast.tone]}`}>
          {toast.tone === "success" && <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-status-green" />}
          {toast.tone === "error" && <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-status-red" />}
          {toast.tone === "info" && <Info className="mt-0.5 h-5 w-5 shrink-0 text-bordeaux" />}
          <p className="flex-1 text-sm font-medium text-ink">{toast.message}</p>
          <button type="button" className="text-muted" onClick={() => dismiss(toast.id)} aria-label="Fechar aviso">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
