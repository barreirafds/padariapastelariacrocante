import { useCallback, useEffect, useState } from "react";
import { FileDown, Printer } from "lucide-react";
import type { Category, ProductionAggregate, ProductionPeriod } from "@/types";
import { ProductionPeriod as Periods } from "@/types";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listCategories } from "@/services/catalog";
import { exportProduction, exportProductionProductDetail, getProduction, prepareProductionItem } from "@/services/production";
import { downloadBlob, downloadText, toCsv } from "@/utils/csv";
import { formatAmount } from "@/utils/money";
import { formatLongDate, lisbonToday, timeInRange } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { useSettings } from "@/contexts/SettingsContext";

export function ProductionPage() {
  const toast = useToast();
  const { settings } = useSettings();
  const [date, setDate] = useState(lisbonToday());
  const [period, setPeriod] = useState<ProductionPeriod>(Periods.ALL);
  const [category, setCategory] = useState("");
  const [productId, setProductId] = useState<number | "">("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [day, setDay] = useState<Awaited<ReturnType<typeof getProduction>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  usePageTitle("Produção Diária");

  useEffect(() => {
    listCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDay(await getProduction({ date, category, timeFrom, timeTo, period }));
    } catch (caught) {
      setError(getErrorMessage(caught));
      setDay(null);
    } finally {
      setLoading(false);
    }
  }, [category, date, period, timeFrom, timeTo]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = (day?.items ?? []).map((item) => ({
    ...item,
    lines: item.lines.filter((line) => {
      if (!timeInRange(line.pickupTime, timeFrom, timeTo)) return false;
      if (!line.pickupTime || period === Periods.ALL) return true;
      if (period === Periods.MORNING) return line.pickupTime < "14:00";
      return line.pickupTime >= "14:00";
    }),
  })).filter((item) => item.lines.length > 0);

  const filteredItems = productId === "" ? items : items.filter((item) => item.productId === productId);
  const selectedProduct = productId === "" ? null : filteredItems[0] ?? null;

  useEffect(() => {
    if (productId !== "" && !items.some((item) => item.productId === productId)) {
      setProductId("");
    }
  }, [items, productId]);

  useEffect(() => {
    if (selectedProduct) {
      setOpen(selectedProduct.productId);
    }
  }, [selectedProduct]);

  async function markLinesPrepared(
    lines: { orderItemId: number | null; quantity: number; estimatedWeight: string | null; status: string }[],
    busy: string,
    message: string,
  ) {
    setBusyId(busy);
    try {
      const pending = lines.filter((line) => line.orderItemId != null && line.status !== "READY");
      if (pending.length === 0) {
        toast.info("Já está tudo preparado neste grupo.");
        return;
      }
      for (const line of pending) {
        await prepareProductionItem(line.orderItemId as number, {
          preparedQuantity: line.quantity > 0 ? line.quantity : 1,
          preparedWeight: line.estimatedWeight == null || line.estimatedWeight === ""
            ? null
            : Number(String(line.estimatedWeight).replace(",", ".")),
          status: "READY",
        });
      }
      toast.success(message);
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  }

  async function markProduct(item: ProductionAggregate) {
    await markLinesPrepared(
      item.lines,
      `product-${item.productId}`,
      `${item.productName} marcado como preparado.`,
    );
  }

  async function markLine(orderItemId: number) {
    const line = items.flatMap((item) => item.lines).find((entry) => entry.orderItemId === orderItemId);
    if (!line) {
      toast.error("Linha de produção não encontrada.");
      return;
    }
    await markLinesPrepared([line], `line-${orderItemId}`, "Linha marcada como preparada.");
  }

  async function exportCsv() {
    if (selectedProduct) {
      exportProductionProductDetail(selectedProduct.productName, selectedProduct.lines, date);
      toast.success(`CSV de ${selectedProduct.productName} descarregado.`);
      return;
    }
    try {
      const blob = await exportProduction({ date, category, timeFrom, timeTo, period });
      if (blob.type.includes("json") || blob.type.startsWith("text/html")) {
        throw new Error("export");
      }
      downloadBlob(blob, `producao-${date}.csv`);
    } catch {
      const rows = items.map((item) => ({
        Produto: item.productName,
        Categoria: item.categoryName,
        Quantidade: item.totalQuantity,
        "Peso estimado": item.totalEstimatedWeight ?? "",
        "Peso confirmado": item.totalConfirmedWeight ?? "",
        Preparado: item.preparedQuantity,
        "Por preparar": item.remainingQuantity,
        Encomendas: item.orderCount,
      }));
      downloadText(toCsv(rows), `producao-${date}.csv`);
      toast.info("CSV gerado a partir da produção carregada.");
    }
  }

  function printList() {
    document.body.classList.add("printing-production");
    window.print();
    document.body.classList.remove("printing-production");
  }

  return (
    <div>
      <PageHeader
        title="Produção Diária"
        description="Quantidades por produto e lista de encomendas para completar no balcão."
        actions={
          <>
            <Button variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={printList}>Imprimir</Button>
            <Button variant="secondary" icon={<FileDown className="h-4 w-4" />} onClick={() => void exportCsv()}>
              {selectedProduct ? "Descarregar lista" : "Exportar CSV"}
            </Button>
          </>
        }
      />
      <div className="panel mb-4 grid gap-3 p-4 md:grid-cols-3 lg:grid-cols-5">
        <Field label="Data"><TextInput type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
        <Field label="Categoria">
          <SelectInput value={category} onChange={(event) => { setCategory(event.target.value); setProductId(""); }}>
            <option value="">Todas</option>
            {categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
          </SelectInput>
        </Field>
        <Field label="Produto" hint="Ex.: Pão de Jamón — lista nº papel + cliente + quantidade">
          <SelectInput
            value={productId === "" ? "" : String(productId)}
            onChange={(event) => setProductId(event.target.value ? Number(event.target.value) : "")}
          >
            <option value="">Todos os produtos</option>
            {items.map((item) => (
              <option key={item.productId} value={item.productId}>
                {item.productName} ({item.totalQuantity})
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Hora desde"><TextInput type="time" value={timeFrom} onChange={(event) => setTimeFrom(event.target.value)} /></Field>
        <Field label="Hora até"><TextInput type="time" value={timeTo} onChange={(event) => setTimeTo(event.target.value)} /></Field>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {([
          [Periods.ALL, "Dia inteiro"],
          [Periods.MORNING, "Manhã"],
          [Periods.AFTERNOON, "Tarde"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" className={period === value ? "chip chip-active" : "chip"} onClick={() => setPeriod(value)}>{label}</button>
        ))}
      </div>
      {error && <p className="mb-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error}</p>}
      {loading ? <TableSkeleton /> : filteredItems.length === 0 ? (
        <div className="panel"><EmptyState title="Sem produção" message="Não há produtos para preparar nesta data." /></div>
      ) : selectedProduct ? (
        <div className="space-y-3">
          <article className="panel p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{selectedProduct.productName}</h2>
                <p className="text-sm text-muted">
                  {selectedProduct.categoryName} · {selectedProduct.lines.length} encomendas · total {selectedProduct.totalQuantity}
                  {selectedProduct.totalEstimatedWeight ? ` · ${formatAmount(selectedProduct.totalEstimatedWeight)} kg` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" icon={<FileDown className="h-4 w-4" />} onClick={() => void exportCsv()}>
                  Descarregar lista
                </Button>
                <Button size="md" loading={busyId === `product-${selectedProduct.productId}`} onClick={() => void markProduct(selectedProduct)}>
                  Marcar como preparado
                </Button>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-2 pr-3 font-semibold">Nº papel</th>
                    <th className="py-2 pr-3 font-semibold">Nº encomenda</th>
                    <th className="py-2 pr-3 font-semibold">Cliente</th>
                    <th className="py-2 pr-3 font-semibold">Quantidade</th>
                    <th className="py-2 pr-3 font-semibold">Peso</th>
                    <th className="py-2 pr-3 font-semibold">Hora</th>
                    <th className="py-2 pr-3 font-semibold">Notas</th>
                    <th className="py-2 font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {selectedProduct.lines.map((line, index) => (
                    <tr key={`${line.orderItemId ?? index}`} className="border-b border-line/70">
                      <td className="py-3 pr-3 font-semibold text-bordeaux">{line.paperNumber || "—"}</td>
                      <td className="py-3 pr-3 text-muted">{line.orderNumber || "-"}</td>
                      <td className="py-3 pr-3 font-medium">{line.customerName || "—"}</td>
                      <td className="py-3 pr-3 font-semibold">{line.quantity}</td>
                      <td className="py-3 pr-3">{line.estimatedWeight ? `${formatAmount(line.estimatedWeight)} kg` : "—"}</td>
                      <td className="py-3 pr-3">{line.pickupTime || "—"}</td>
                      <td className="py-3 pr-3 text-muted">{line.notes || "—"}</td>
                      <td className="py-3 text-right">
                        {line.orderItemId != null && line.status !== "READY" && (
                          <Button size="md" variant="secondary" loading={busyId === `line-${line.orderItemId}`} onClick={() => void markLine(line.orderItemId!)}>
                            Preparada
                          </Button>
                        )}
                        {line.status === "READY" && <span className="text-xs font-semibold text-muted">Pronta</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const progress = item.lines.length ? Math.min(100, Math.round((item.preparedQuantity / item.lines.length) * 100)) : 0;
            return (
              <article key={item.productId} className="panel p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{item.productName}</h2>
                    <p className="text-sm text-muted">{item.categoryName} · {item.orderCount} encomendas</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      icon={<FileDown className="h-4 w-4" />}
                      onClick={() => {
                        exportProductionProductDetail(item.productName, item.lines, date);
                        toast.success(`CSV de ${item.productName} descarregado.`);
                      }}
                    >
                      Lista CSV
                    </Button>
                    <Button size="md" loading={busyId === `product-${item.productId}`} onClick={() => void markProduct(item)}>Marcar como preparado</Button>
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                  <div><dt className="text-muted">Quantidade</dt><dd className="text-lg font-semibold">{item.totalQuantity}</dd></div>
                  <div><dt className="text-muted">Peso estimado</dt><dd className="font-semibold">{item.totalEstimatedWeight ? `${formatAmount(item.totalEstimatedWeight)} kg` : "-"}</dd></div>
                  <div><dt className="text-muted">Peso confirmado</dt><dd className="font-semibold">{item.totalConfirmedWeight ? `${formatAmount(item.totalConfirmedWeight)} kg` : "-"}</dd></div>
                  <div><dt className="text-muted">Por preparar</dt><dd className="font-semibold">{item.remainingQuantity}</dd></div>
                </dl>
                {item.pricingType === "HYBRID" && (
                  <p className="mt-2 text-sm">Sonhos: {item.unitPricedQuantity ?? 0} un. ao preço unitário · {item.weightPricedQuantity ?? 0} un. ao preço por peso. Total a produzir: {item.totalQuantity} un.{item.totalEstimatedWeight ? ` / ${formatAmount(item.totalEstimatedWeight)} kg` : ""}.</p>
                )}
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream">
                  <div className="h-full bg-bordeaux" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">{item.preparedQuantity} de {item.lines.length} encomendas prontas · {item.pickupTimes.join(", ") || "várias horas"}</p>
                <button type="button" className="mt-3 text-sm font-semibold text-bordeaux" onClick={() => setOpen(open === item.productId ? null : item.productId)}>
                  {open === item.productId ? "Ocultar encomendas" : "Ver encomendas"}
                </button>
                {open === item.productId && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-muted">
                          <th className="py-2 pr-3 font-semibold">Nº papel</th>
                          <th className="py-2 pr-3 font-semibold">Nº</th>
                          <th className="py-2 pr-3 font-semibold">Cliente</th>
                          <th className="py-2 pr-3 font-semibold">Qtd</th>
                          <th className="py-2 pr-3 font-semibold">Hora</th>
                          <th className="py-2 font-semibold" />
                        </tr>
                      </thead>
                      <tbody>
                        {item.lines.map((line, index) => (
                          <tr key={`${line.orderItemId ?? index}`} className="border-b border-line/70">
                            <td className="py-2 pr-3 font-semibold text-bordeaux">{line.paperNumber || "—"}</td>
                            <td className="py-2 pr-3 text-muted">{line.orderNumber}</td>
                            <td className="py-2 pr-3">{line.customerName || "—"}</td>
                            <td className="py-2 pr-3 font-semibold">
                              {line.quantity}
                              {line.estimatedWeight ? ` · ${formatAmount(line.estimatedWeight)} kg` : ""}
                            </td>
                            <td className="py-2 pr-3">{line.pickupTime || "—"}</td>
                            <td className="py-2 text-right">
                              {line.orderItemId != null && line.status !== "READY" && (
                                <Button size="md" variant="secondary" loading={busyId === `line-${line.orderItemId}`} onClick={() => void markLine(line.orderItemId!)}>
                                  Preparada
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <div className="production-print">
        <h1>{settings.businessName} - Produção</h1>
        <p>
          {formatLongDate(date)} · {period === Periods.MORNING ? "Manhã" : period === Periods.AFTERNOON ? "Tarde" : "Dia inteiro"}
          {selectedProduct ? ` · ${selectedProduct.productName}` : ""}
        </p>
        {selectedProduct ? (
          <table>
            <thead>
              <tr>
                <th>Nº papel</th>
                <th>Nº encomenda</th>
                <th>Cliente</th>
                <th>Quantidade</th>
                <th>Peso</th>
                <th>Hora</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {selectedProduct.lines.map((line, index) => (
                <tr key={`${line.orderItemId ?? index}`}>
                  <td>{line.paperNumber || "-"}</td>
                  <td>{line.orderNumber}</td>
                  <td>{line.customerName}</td>
                  <td>{line.quantity}</td>
                  <td>{line.estimatedWeight ? `${formatAmount(line.estimatedWeight)} kg` : "-"}</td>
                  <td>{line.pickupTime || "-"}</td>
                  <td>{line.notes || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table>
            <thead>
              <tr><th>Produto</th><th>Categoria</th><th>Quantidade</th><th>Peso</th><th>Encomendas</th><th>Notas</th></tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.productId}>
                  <td>{item.productName}</td>
                  <td>{item.categoryName}</td>
                  <td>{item.totalQuantity}</td>
                  <td>{item.totalEstimatedWeight ? `${formatAmount(item.totalEstimatedWeight)} kg` : "-"}</td>
                  <td>{item.orderCount}</td>
                  <td>{item.lines.map((line) => line.notes).filter(Boolean).join("; ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>Lista de produção sem preços nem dados de pagamento.</p>
      </div>
    </div>
  );
}
