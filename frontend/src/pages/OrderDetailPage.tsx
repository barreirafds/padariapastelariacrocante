import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import type { Order } from "@/types";
import { useSettings } from "@/contexts/SettingsContext";
import { useToast } from "@/contexts/ToastContext";
import { useOrderActions } from "@/features/orders/useOrderActions";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { PaymentBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { usePageTitle } from "@/hooks/usePageTitle";
import { apiItemFromOrderItem, getOrder, updateOrder } from "@/services/orders";
import { formatDate, formatDateTime, formatTime, isOverdue } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { PAYMENT_METHOD_LABEL, formatProductPrice } from "@/utils/labels";
import { formatAmount, formatCurrency } from "@/utils/money";
import { formatPhone } from "@/utils/phone";

export function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { settings } = useSettings();
  const [order, setOrder] = useState<Order | null>(null);
  const [weights, setWeights] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingWeights, setSavingWeights] = useState(false);
  const [error, setError] = useState("");
  usePageTitle(order?.orderNumber || "Encomenda");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const next = await getOrder(Number(id));
      setOrder(next);
      setWeights(Object.fromEntries(next.items.map((item) => [item.id, item.finalWeight ?? ""])));
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [id]);

  const actions = useOrderActions(() => void load());

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setOrder((current) => current ? { ...current } : current), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  async function saveWeights() {
    if (!order) return;
    setSavingWeights(true);
    try {
      const next = await updateOrder(order.id, {
        customerId: order.customerId,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        pickupAt: order.pickupDateTime,
        notes: order.notes || null,
        version: order.version,
        items: order.items.map((item) => {
          const mapped = apiItemFromOrderItem(item);
          if (!mapped.weightKg) return mapped;
          const entered = (weights[item.id] ?? "").trim().replace(",", ".");
          return { ...mapped, weightKg: entered || mapped.weightKg };
        }),
      });
      setOrder(next);
      toast.success("Pesos finais atualizados.");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSavingWeights(false);
    }
  }

  if (loading) return <PageSkeleton />;
  if (error || !order) return <p className="rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error || "Encomenda não encontrada."}</p>;

  const overdue = order.overdue || isOverdue(order.pickupDateTime, order.status, settings.overdueMinutes);
  const closed = order.status === "DELIVERED" || order.status === "CANCELLED";

  return (
    <div className="space-y-4">
      <PageHeader
        title={order.orderNumber || `Encomenda ${order.id}`}
        description={`Registada em ${formatDateTime(order.createdAt)} por ${order.createdByName}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => actions.print(order)}>Imprimir</Button>
            {!closed && <Link to={`/encomendas/${order.id}/editar`} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-white px-4 font-semibold"><Pencil className="h-4 w-4" /> Editar</Link>}
          </>
        }
      />
      <section className="panel grid gap-4 p-4 md:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Cliente</p>
          <p className="text-lg font-semibold">{order.customerName}</p>
          <p>{formatPhone(order.customerPhone)}</p>
          {order.customerEmail && <p className="text-sm text-muted">{order.customerEmail}</p>}
          {order.customerId && <Link className="text-sm font-semibold text-bordeaux" to={`/clientes/${order.customerId}`}>Ver ficha do cliente</Link>}
        </div>
        <div>
          <p className="text-sm text-muted">Recolha</p>
          <p className="text-2xl font-semibold">{formatDate(order.pickupDateTime)} · {formatTime(order.pickupDateTime)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge status={order.status} overdue={overdue} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
        </div>
      </section>
      {order.depositWarning && <p className="rounded-xl bg-status-red-50 px-4 py-3 text-sm font-semibold text-status-red">A caução obrigatória de {formatCurrency(order.requiredDeposit)} ainda não foi recebida.</p>}
      {order.status === "CANCELLED" && <p className="rounded-xl bg-status-grey-50 px-4 py-3 text-sm">Cancelada{order.cancellationReason ? `: ${order.cancellationReason}` : ""}.</p>}
      <section className="panel overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Qtd.</th>
              <th>Peso</th>
              <th>Preço</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>
                  <p className="font-semibold">{item.productName}</p>
                  {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                </td>
                <td>{item.quantity}</td>
                <td>{item.finalWeight || item.estimatedWeight ? `${formatAmount(item.finalWeight || item.estimatedWeight)} kg` : "-"}{item.finalWeight ? "" : item.estimatedWeight ? " est." : ""}</td>
                <td>{formatProductPrice(item)}</td>
                <td>{formatCurrency(item.subtotal)}{item.finalSubtotal == null && item.pricingType !== "UNIT" ? " *" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Metric label="Total estimado" value={formatCurrency(order.estimatedTotal)} />
        <Metric label="Total final" value={order.finalTotal ? formatCurrency(order.finalTotal) : "Estimado"} />
        <Metric label="Total" value={`${formatCurrency(order.total)}${order.totalIsEstimated ? " (estimado)" : ""}`} />
        <Metric label="Caução obrigatória" value={formatCurrency(order.requiredDeposit)} />
        <Metric label="Valor pago" value={formatCurrency(order.amountPaid)} />
        <Metric label="Valor em falta" value={formatCurrency(order.outstanding)} />
        {order.refundDue !== "0.00" && <Metric label="A reembolsar" value={formatCurrency(order.refundDue)} />}
      </section>
      {order.notes && <section className="panel p-4"><h2 className="font-semibold">Observações</h2><p className="mt-1 whitespace-pre-wrap text-sm">{order.notes}</p></section>}
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">Pesos finais</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {order.items.filter((item) => item.pricingType !== "UNIT").map((item) => (
            <Field key={item.id} label={`${item.productName} (kg)`}>
              <TextInput inputMode="decimal" value={weights[item.id] ?? ""} onChange={(event) => setWeights((current) => ({ ...current, [item.id]: event.target.value }))} />
            </Field>
          ))}
        </div>
        {order.items.some((item) => item.pricingType !== "UNIT") && <Button className="mt-3" loading={savingWeights} onClick={() => void saveWeights()}>Confirmar pesos</Button>}
        {order.items.every((item) => item.pricingType === "UNIT") && <p className="text-sm text-muted">Esta encomenda não tem produtos por peso.</p>}
      </section>
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">Pagamentos</h2>
        {order.payments.length === 0 ? <p className="text-sm text-muted">Ainda não há movimentos.</p> : (
          <ul className="divide-y divide-line">
            {order.payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span>{formatDateTime(payment.createdAt)} · {PAYMENT_METHOD_LABEL[payment.paymentMethod]} · {payment.registeredByName}</span>
                <span className="font-semibold">{payment.transactionType === "REFUND" ? "Reembolso " : ""}{formatCurrency(payment.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex flex-wrap gap-2">
        {order.status === "PENDING" && <Button variant="secondary" onClick={() => void actions.changeStatus(order, "IN_PREPARATION")}>Em preparação</Button>}
        {(order.status === "PENDING" || order.status === "IN_PREPARATION") && <Button variant="secondary" onClick={() => void actions.changeStatus(order, "READY")}>Marcar como pronta</Button>}
        {!closed && order.status === "READY" && <Button onClick={() => void actions.deliver(order, false)}>Entregar</Button>}
        {!closed && order.status === "READY" && order.paymentStatus !== "PAID" && <Button variant="gold" onClick={() => void actions.deliver(order, true)}>Entregar e marcar como pago</Button>}
        {!closed && <Button variant="secondary" onClick={() => actions.pay(order)}>Registar pagamento</Button>}
        {order.refundDue !== "0.00" && <Button variant="secondary" onClick={() => actions.refund(order)}>Registar reembolso</Button>}
        {!closed && <Button variant="danger" onClick={() => actions.askCancel(order)}>Cancelar encomenda</Button>}
        <Button variant="ghost" onClick={() => void actions.duplicate(order)}>Duplicar</Button>
      </div>
      {actions.dialogs}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="panel p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </article>
  );
}
