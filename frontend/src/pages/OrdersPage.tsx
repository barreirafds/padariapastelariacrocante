import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pencil, Printer, Search } from "lucide-react";
import type { Order, OrderListFilter, PaymentStatus, Product } from "@/types";
import { OrderListFilter as Filters, PaymentStatus as PaymentStatusValue } from "@/types";
import { useSettings } from "@/contexts/SettingsContext";
import { useOrderActions } from "@/features/orders/useOrderActions";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { PaymentBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listProducts } from "@/services/catalog";
import { listOrders } from "@/services/orders";
import { isOverdue, formatDate, formatTime } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { PAYMENT_STATUS_LABEL } from "@/utils/labels";
import { formatCurrency, toCents } from "@/utils/money";
import { formatPhone } from "@/utils/phone";

const FILTERS: { id: OrderListFilter; label: string }[] = [
  { id: Filters.ALL, label: "Todas" },
  { id: Filters.TODAY, label: "Hoje" },
  { id: Filters.TOMORROW, label: "Amanhã" },
  { id: Filters.UPCOMING, label: "Próximas" },
  { id: Filters.PENDING, label: "Pendentes" },
  { id: Filters.IN_PREPARATION, label: "Em Preparação" },
  { id: Filters.READY, label: "Prontas" },
  { id: Filters.OVERDUE, label: "Em Atraso" },
  { id: Filters.DELIVERED, label: "Entregues" },
  { id: Filters.CANCELLED, label: "Canceladas" },
];

export function OrdersPage() {
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [more, setMore] = useState(false);
  usePageTitle("Encomendas");

  const filter = (params.get("filtro") as OrderListFilter) || Filters.ALL;
  const q = params.get("q") ?? "";
  const debouncedQ = useDebouncedValue(q, 300);
  const page = Number(params.get("pagina") ?? "0");
  const sort = params.get("ordem") ?? "pickupDateTime,asc";
  const from = params.get("de") ?? "";
  const to = params.get("ate") ?? "";
  const paymentStatus = (params.get("pagamento") as PaymentStatus | "") || "";
  const productId = params.get("produto") ? Number(params.get("produto")) : "";
  const pickupTimeFrom = params.get("horaDe") ?? "";
  const pickupTimeTo = params.get("horaAte") ?? "";

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== "pagina") next.delete("pagina");
    setParams(next);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listOrders({
        q: debouncedQ,
        filter,
        from,
        to,
        paymentStatus,
        productId,
        pickupTimeFrom,
        pickupTimeTo,
        page,
        size: 20,
        sort,
      });
      setOrders(result.items);
      setTotal(result.total);
    } catch (caught) {
      setError(getErrorMessage(caught));
      setOrders([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, filter, from, page, paymentStatus, pickupTimeFrom, pickupTimeTo, productId, sort, to]);

  const actions = useOrderActions(() => void load());

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
      void load();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    listProducts({ active: "", size: 200 }).then((result) => setProducts(result.items)).catch(() => setProducts([]));
  }, []);

  const visible = orders.map((order) => ({
    ...order,
    overdue: order.overdue || isOverdue(order.pickupDateTime, order.status, settings.overdueMinutes, now),
  }));

  return (
    <div>
      <PageHeader
        title="Encomendas"
        description="Consulte, atualize e imprima as encomendas do balcão."
        actions={<Link to="/encomendas/nova" className="inline-flex min-h-12 items-center rounded-xl bg-bordeaux px-4 font-semibold text-white">Nova encomenda</Link>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button key={item.id} type="button" className={filter === item.id ? "chip chip-active" : "chip"} onClick={() => setParam("filtro", item.id === Filters.ALL ? "" : item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="panel mb-4 space-y-3 p-4">
        <div className="relative">
          <label className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line bg-white px-3 focus-within:border-bordeaux focus-within:shadow-[0_0_0_3px_rgba(130,28,36,0.12)]">
            <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            <input
              className="min-h-11 w-full min-w-0 border-0 bg-transparent text-ink outline-none placeholder:text-muted"
              placeholder="Nome, telefone, nº papel ou nº da encomenda"
              value={q}
              onChange={(event) => setParam("q", event.target.value)}
              aria-label="Pesquisar encomendas"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="md" onClick={() => setMore((value) => !value)}>Mais filtros</Button>
          <Field label="">
            <SelectInput aria-label="Ordenar" value={sort} onChange={(event) => setParam("ordem", event.target.value)}>
              <option value="pickupDateTime,asc">Recolha mais próxima</option>
              <option value="pickupDateTime,desc">Recolha mais distante</option>
              <option value="createdAt,desc">Criação mais recente</option>
              <option value="createdAt,asc">Criação mais antiga</option>
              <option value="total,desc">Maior valor</option>
              <option value="total,asc">Menor valor</option>
            </SelectInput>
          </Field>
        </div>
        {more && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Desde"><TextInput type="date" value={from} onChange={(event) => setParam("de", event.target.value)} /></Field>
            <Field label="Até"><TextInput type="date" value={to} onChange={(event) => setParam("ate", event.target.value)} /></Field>
            <Field label="Pagamento">
              <SelectInput value={paymentStatus} onChange={(event) => setParam("pagamento", event.target.value)}>
                <option value="">Todos</option>
                {Object.values(PaymentStatusValue).map((status) => <option key={status} value={status}>{PAYMENT_STATUS_LABEL[status]}</option>)}
              </SelectInput>
            </Field>
            <Field label="Produto">
              <SelectInput value={String(productId)} onChange={(event) => setParam("produto", event.target.value)}>
                <option value="">Todos</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </SelectInput>
            </Field>
            <Field label="Hora desde"><TextInput type="time" value={pickupTimeFrom} onChange={(event) => setParam("horaDe", event.target.value)} /></Field>
            <Field label="Hora até"><TextInput type="time" value={pickupTimeTo} onChange={(event) => setParam("horaAte", event.target.value)} /></Field>
          </div>
        )}
      </div>
      {error && <p className="mb-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red" role="alert">{error}</p>}
      {loading ? <TableSkeleton /> : visible.length === 0 ? (
        <div className="panel"><EmptyState title="Sem encomendas" message="Não há encomendas para os filtros escolhidos." action={<Link to="/encomendas/nova" className="font-semibold text-bordeaux">Criar encomenda</Link>} /></div>
      ) : (
        <>
          <div className="panel hidden overflow-x-auto md:block">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nº papel</th>
                  <th>Nº encomenda</th>
                  <th>Cliente</th>
                  <th>Telefone</th>
                  <th><button type="button" className="sort" onClick={() => setParam("ordem", sort === "pickupDateTime,asc" ? "pickupDateTime,desc" : "pickupDateTime,asc")}>Data de Recolha</button></th>
                  <th>Hora de Recolha</th>
                  <th><button type="button" className="sort" onClick={() => setParam("ordem", sort === "total,desc" ? "total,asc" : "total,desc")}>Total</button></th>
                  <th>Valor Pago</th>
                  <th>Valor em Falta</th>
                  <th>Estado</th>
                  <th>Pagamento</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => (
                  <tr key={order.id}>
                    <td className="font-semibold"><Link className="text-bordeaux" to={`/encomendas/${order.id}`}>{order.paperNumber || "—"}</Link></td>
                    <td><Link className="text-muted" to={`/encomendas/${order.id}`}>{order.orderNumber || `#${order.id}`}</Link></td>
                    <td>{order.customerName}</td>
                    <td>{formatPhone(order.customerPhone)}</td>
                    <td>{formatDate(order.pickupDateTime)}</td>
                    <td className="font-semibold">{formatTime(order.pickupDateTime)}</td>
                    <td>{formatCurrency(order.total)}{order.totalIsEstimated ? " *" : ""}{order.depositWarning ? <span className="mt-1 block text-xs font-semibold text-status-red">Caução em falta</span> : null}</td>
                    <td>{formatCurrency(order.amountPaid)}</td>
                    <td>{formatCurrency(order.outstanding)}</td>
                    <td className="whitespace-nowrap"><StatusBadge status={order.status} overdue={order.overdue} /></td>
                    <td className="whitespace-nowrap"><PaymentBadge status={order.paymentStatus} /></td>
                    <td className="whitespace-nowrap"><RowActions order={order} actions={actions} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {visible.map((order) => (
              <article key={order.id} className="panel p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/encomendas/${order.id}`} className="text-lg font-semibold text-bordeaux">
                      {order.paperNumber ? `Nº papel ${order.paperNumber}` : (order.orderNumber || `#${order.id}`)}
                    </Link>
                    {order.paperNumber && <p className="text-sm text-muted">{order.orderNumber || `#${order.id}`}</p>}
                    <p className="font-medium">{order.customerName}</p>
                    <p className="text-sm text-muted">{formatPhone(order.customerPhone)}</p>
                  </div>
                  <StatusBadge status={order.status} overdue={order.overdue} />
                </div>
                <p className="mt-3 text-lg font-semibold">{formatDate(order.pickupDateTime)} · {formatTime(order.pickupDateTime)}</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-muted">Total</dt><dd className="font-semibold">{formatCurrency(order.total)}</dd></div>
                  <div><dt className="text-muted">Pago</dt><dd className="font-semibold">{formatCurrency(order.amountPaid)}</dd></div>
                  <div><dt className="text-muted">Em falta</dt><dd className="font-semibold">{formatCurrency(order.outstanding)}</dd></div>
                </dl>
                <div className="mt-3"><PaymentBadge status={order.paymentStatus} /></div>
                {order.depositWarning && <p className="mt-2 text-sm font-semibold text-status-red">Caução obrigatória por liquidar.</p>}
                <div className="mt-4"><RowActions order={order} actions={actions} /></div>
              </article>
            ))}
          </div>
          <div className="mt-4">
            <Pagination page={page} size={20} total={total} onPage={(next) => setParam("pagina", String(next))} />
          </div>
        </>
      )}
      {actions.dialogs}
    </div>
  );
}

function RowActions({
  order,
  actions,
  compact = false,
}: {
  order: Order;
  actions: ReturnType<typeof useOrderActions>;
  compact?: boolean;
}) {
  const cancelled = order.status === "CANCELLED";
  const delivered = order.status === "DELIVERED";
  const closed = cancelled || delivered;
  const paid = order.paymentStatus === "PAID"
    || toCents(order.outstanding) <= 0
    || toCents(order.amountPaid) >= toCents(order.total);
  const canMarkReady = order.status === "PENDING" || order.status === "IN_PREPARATION";
  const editClass = compact
    ? "inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-white px-3 text-sm font-semibold"
    : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold";

  return (
    <div className={compact ? "inline-flex flex-nowrap items-center gap-2 whitespace-nowrap" : "flex flex-wrap gap-2"}>
      <Button size="md" className={compact ? "shrink-0 whitespace-nowrap" : undefined} variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={() => actions.print(order)}>Imprimir</Button>
      {!cancelled && (
        <Link to={`/encomendas/${order.id}/editar`} className={editClass}>
          <Pencil className="h-4 w-4" /> Editar
        </Link>
      )}
      {!closed && !paid && (
        <Button size="md" className={compact ? "shrink-0 whitespace-nowrap" : undefined} variant="success" onClick={() => actions.pay(order)}>Pagar</Button>
      )}
      {!closed && canMarkReady && (
        <Button size="md" className={compact ? "shrink-0 whitespace-nowrap" : undefined} variant="secondary" onClick={() => void actions.changeStatus(order, "READY")}>Marcar pronta</Button>
      )}
      {!closed && (
        <Button size="md" className={compact ? "shrink-0 whitespace-nowrap" : undefined} variant="success" onClick={() => void actions.deliver(order, false)}>Entregar</Button>
      )}
      {!closed && (
        <Button size="md" className={compact ? "shrink-0 whitespace-nowrap" : undefined} variant="danger" onClick={() => actions.askCancel(order)}>Cancelar</Button>
      )}
    </div>
  );
}
