import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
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
  saveAsPdf: boolean;
}

interface PrintContextValue {
  openReceipt: (order: Order) => void;
}

const PrintContext = createContext<PrintContextValue | null>(null);

function receiptPageCss(request: PrintRequest): string {
  const customerReceipt = request.copies.includes(ReceiptCopyValue.CUSTOMER) || request.format === PrintFormatValue.MM80;
  if (!customerReceipt && request.format === PrintFormatValue.A4) {
    return "@page { size: A4; margin: 10mm; }";
  }
  const width = customerReceipt || request.format !== PrintFormatValue.MM58 ? "8cm" : "58mm";
  const root = document.querySelector<HTMLElement>(".print-root");
  const pages = [...document.querySelectorAll<HTMLElement>(".print-root .receipt-page")];
  if (!root || pages.length === 0) {
    return `@page { size: ${width} 200mm; margin: 0; }`;
  }
  const previous = root.getAttribute("style");
  root.style.display = "block";
  root.style.position = "absolute";
  root.style.left = "-10000px";
  root.style.top = "0";
  root.style.width = width;
  const rules = pages.map((page, index) => {
    const name = `receipt-sheet-${index}`;
    page.style.setProperty("page", name);
    // A few extra pixels keep the last line on the same sheet after print rounding.
    const height = Math.max(1, Math.ceil(page.scrollHeight) + 24);
    return `@page ${name} { size: ${width} ${height}px; margin: 0; }`;
  });
  if (previous == null) root.removeAttribute("style");
  else root.setAttribute("style", previous);
  return rules.join("\n");
}

export function PrintProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [request, setRequest] = useState<PrintRequest | null>(null);
  const [draft, setDraft] = useState<Omit<PrintRequest, "saveAsPdf"> | null>(null);
  const printingRef = useRef(false);
  const cleanedRef = useRef(false);

  const openReceipt = (order: Order) => {
    const copies: ReceiptCopy[] = [];
    if (settings.enableCustomerCopy) copies.push(ReceiptCopyValue.CUSTOMER);
    if (settings.enableInternalCopy) copies.push(ReceiptCopyValue.INTERNAL);
    if (copies.length === 0) copies.push(ReceiptCopyValue.CUSTOMER);
    setDraft({ order, copies, format: copies.includes(ReceiptCopyValue.CUSTOMER) ? PrintFormatValue.MM80 : settings.printFormat });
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
    // Close the modal first so it cannot appear in the print surface.
    setDraft(null);
    cleanedRef.current = false;
    setRequest({ ...draft, copies, saveAsPdf });
  };

  useEffect(() => {
    if (!request || printingRef.current) return;
    printingRef.current = true;
    const previousTitle = document.title;
    document.title = request.saveAsPdf
      ? `${request.order.orderNumber || "encomenda"}.pdf`
      : "Pastelaria Crocante";
    document.body.classList.add("printing-receipt");
    const pageStyle = document.createElement("style");
    pageStyle.id = "receipt-page-size";
    document.head.appendChild(pageStyle);

    const cleanup = () => {
      if (cleanedRef.current) return;
      cleanedRef.current = true;
      document.body.classList.remove("printing-receipt");
      document.getElementById("receipt-page-size")?.remove();
      document.querySelectorAll<HTMLElement>(".print-root .receipt-page").forEach((page) => {
        page.style.removeProperty("page");
      });
      document.title = previousTitle;
      printingRef.current = false;
      setRequest(null);
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);

    const timer = window.setTimeout(() => {
      // Chromium ignores "size: 8cm auto", so the PDF/RawBT page must use a measured length.
      pageStyle.textContent = receiptPageCss(request);
      window.print();
      // Fallback if afterprint never fires (some mobile browsers).
      window.setTimeout(cleanup, 1500);
    }, 100);

    return () => {
      window.clearTimeout(timer);
      cleanup();
    };
  }, [request]);

  const value = useMemo(
    () => ({ openReceipt }),
    [settings.enableCustomerCopy, settings.enableInternalCopy, settings.printFormat],
  );

  const printPortal =
    typeof document !== "undefined"
      ? createPortal(
          <div className="print-root" aria-hidden={!request}>
            {request?.copies.map((copy) => (
              <ReceiptDocument
                key={copy}
                order={request.order}
                settings={settings}
                copy={copy}
                format={request.format}
              />
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <PrintContext.Provider value={value}>
      {children}
      {draft && (
        <Modal title="Imprimir encomenda" onClose={() => setDraft(null)}>
          <div className="space-y-4 no-print">
            <fieldset>
              <legend className="field-label">Formato</legend>
              <div className="flex flex-wrap gap-2">
                {([
                  [PrintFormatValue.MM58, "58 mm"],
                  [PrintFormatValue.MM80, "8 cm"],
                  [PrintFormatValue.A4, "A4"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={draft.format === value ? "chip chip-active" : "chip"}
                    onClick={() => setDraft({ ...draft, format: value })}
                  >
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
            <p className="text-xs text-muted">
              A cópia de produção omite preços, pagamentos e dados pessoais desnecessários. Este documento não serve de fatura.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                icon={<Printer className="h-4 w-4" />}
                disabled={draft.copies.length === 0}
                onClick={() => printNow(draft.copies, false)}
              >
                Imprimir
              </Button>
              <Button disabled={draft.copies.length === 0} onClick={() => printNow(draft.copies, true)}>
                Guardar em PDF
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  printNow(
                    [ReceiptCopyValue.CUSTOMER, ReceiptCopyValue.INTERNAL, ReceiptCopyValue.PRODUCTION],
                    false,
                  )
                }
              >
                Imprimir todas
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {printPortal}
    </PrintContext.Provider>
  );
}

export function usePrint() {
  const context = useContext(PrintContext);
  if (!context) throw new Error("usePrint deve ser usado dentro de PrintProvider");
  return context;
}
