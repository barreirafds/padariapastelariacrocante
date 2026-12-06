import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { Printer } from "lucide-react";
import type { Order, PrintFormat, ReceiptCopy } from "@/types";
import { ReceiptCopy as ReceiptCopyValue, PrintFormat as PrintFormatValue } from "@/types";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ReceiptDocument } from "@/components/print/ReceiptDocument";

interface PrintRequest {
  order: Order;
  copies: ReceiptCopy[];
  format: PrintFormat;
}

interface PrintContextValue {
  openReceipt: (order: Order) => void;
}

const PrintContext = createContext<PrintContextValue | null>(null);

export function PrintProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [request, setRequest] = useState<PrintRequest | null>(null);
  const [draft, setDraft] = useState<PrintRequest | null>(null);

  const openReceipt = (order: Order) => {
    const copies: ReceiptCopy[] = [];
    if (settings.enableCustomerCopy) copies.push(ReceiptCopyValue.CUSTOMER);
    if (settings.enableInternalCopy) copies.push(ReceiptCopyValue.INTERNAL);
    if (copies.length === 0) copies.push(ReceiptCopyValue.CUSTOMER);
    setDraft({ order, copies, format: settings.printFormat });
  };

  const toggleCopy = (copy: ReceiptCopy) => {
    setDraft((current) => {
      if (!current) return current;
      const exists = current.copies.includes(copy);
      const copies = exists ? current.copies.filter((item) => item !== copy) : [...current.copies, copy];
      return { ...current, copies };
    });
  };

  const printNow = (copies: ReceiptCopy[], saveAsPdf: boolean) => {
    if (!draft || copies.length === 0) return;
    const next = { ...draft, copies };
    setDraft(next);
    setRequest(next);
    window.setTimeout(() => {
      document.body.classList.add("printing-receipt");
      document.title = saveAsPdf ? `${draft.order.orderNumber || "encomenda"}.pdf` : "Pastelaria Crocante";
      window.print();
      document.body.classList.remove("printing-receipt");
      document.title = "Pastelaria Crocante";
    }, 50);
  };

  const value = useMemo(() => ({ openReceipt }), [settings.enableCustomerCopy, settings.enableInternalCopy, settings.printFormat]);

  return (
    <PrintContext.Provider value={value}>
      {children}
      {draft && (
        <Modal title="Imprimir encomenda" onClose={() => setDraft(null)}>
          <div className="space-y-4">
            <fieldset>
              <legend className="field-label">Formato</legend>
              <div className="flex flex-wrap gap-2">
                {([
                  [PrintFormatValue.MM58, "58 mm"],
                  [PrintFormatValue.MM80, "80 mm"],
                  [PrintFormatValue.A4, "A4"],
                ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={draft.format === value ? "chip chip-active" : "chip"} onClick={() => setDraft({ ...draft, format: value })}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="field-label">Cópias</legend>
              <div className="grid gap-2">
                {([
                  [ReceiptCopyValue.CUSTOMER, "Cópia do Cliente"],
                  [ReceiptCopyValue.INTERNAL, "Cópia Interna"],
                  [ReceiptCopyValue.PRODUCTION, "Cópia de Produção"],
                ] as const).map(([value, label]) => (
                  <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3">
                    <input type="checkbox" checked={draft.copies.includes(value)} onChange={() => toggleCopy(value)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-muted">A cópia de produção omite preços, pagamentos e dados pessoais desnecessários. Este documento não serve de fatura.</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" icon={<Printer className="h-4 w-4" />} disabled={draft.copies.length === 0} onClick={() => printNow(draft.copies, false)}>Imprimir</Button>
              <Button disabled={draft.copies.length === 0} onClick={() => printNow(draft.copies, true)}>Guardar em PDF</Button>
              <Button variant="secondary" onClick={() => printNow([ReceiptCopyValue.CUSTOMER, ReceiptCopyValue.INTERNAL, ReceiptCopyValue.PRODUCTION], false)}>
                Imprimir todas
              </Button>
            </div>
          </div>
        </Modal>
      )}
      <div className="print-root" aria-hidden={!request}>
        {request?.copies.map((copy) => (
          <ReceiptDocument key={copy} order={request.order} settings={settings} copy={copy} format={request.format} />
        ))}
      </div>
    </PrintContext.Provider>
  );
}

export function usePrint() {
  const context = useContext(PrintContext);
  if (!context) throw new Error("usePrint deve ser usado dentro de PrintProvider");
  return context;
}
