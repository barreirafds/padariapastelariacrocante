import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardData, Order } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { DateRangeBar } from "@/components/ui/DateRangeBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { PaymentBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { usePageTitle } from "@/hooks/usePageTitle";
import { getDashboard } from "@/services/dashboard";
import { listOrders } from "@/services/orders";
import { formatDate, formatDateTime, formatTime, lisbonToday, rangeForPreset, type DatePreset } from "@/utils/dates";
import { getErrorMessage, isNotFound } from "@/utils/errors";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/utils/labels";
import { formatCurrency, toCents } from "@/utils/money";
import axios from "axios";

const CHART = ["#821C24", "#C5A059", "#1D4E89", "#1F7A4D", "#171717", "#8A8175", "#A32020"];

const initialRange = rangeForPreset("today");

export function DashboardPage() {
  const { user } = useAuth();
  const admin = user?.role === "ADMIN";
  const [preset, setPreset] = useState<DatePreset>("today");
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  usePageTitle("Painel");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getDashboard(from, to));
    } catch (caught) {
      if (axios.isAxiosError(caught) && caught.response?.status === 403) {
        try {
          setData(await operationalFallback(from, to));
        } catch (inner) {
          setError(getErrorMessage(inner));
          setData(null);
        }
      } else if (isNotFound(caught)) {
        setError("O painel ainda não está disponível no servidor.");
        setData(null);
      } else {
        setError(getErrorMessage(caught));
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <div>
      <PageHeader title="Painel" description="Valores calculados a partir das encomendas registadas." actions={<button type="button" className="chip" onClick={() => void load()}>Atualizar</button>} />
      <DateRangeBar preset={preset} from={from} to={to} onChange={(next) => { setPreset(next.preset); setFrom(next.from); setTo(next.to); }} />
      {loading && !data ? <div className="mt-5"><PageSkeleton /></div> : null}
      {error && <p className="mt-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red" role="alert">{error}</p>}
      {data && (
        <div className="mt-5 space-y-5">
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {admin && <Kpi label="Valor total das encomendas" value={formatCurrency(data.kpis.orderValue)} hint="Sem encomendas canceladas" />}
            {admin && <Kpi label="Valor total recebido" value={formatCurrency(data.kpis.amountReceived)} hint="Pagamentos líquidos" />}
            {admin && <Kpi label="Valor por receber" value={formatCurrency(data.kpis.amountOutstanding)} />}
            <Kpi label="Total de encomendas" value={String(data.kpis.orderCount)} />
            <Kpi label="Pendentes" value={String(data.kpis.pendingCount)} />
            <Kpi label="Em atraso" value={String(data.kpis.overdueCount)} tone="alert" />
            <Kpi label="Entregues" value={String(data.kpis.deliveredCount)} />
            <Kpi label="Canceladas" value={String(data.kpis.cancelledCount)} />
            {admin && <Kpi label="Cauções recebidas" value={formatCurrency(data.kpis.depositsReceived)} />}
            {admin && <Kpi label="Valor médio por encomenda" value={formatCurrency(data.kpis.averageOrderValue)} />}
            {admin && <Kpi label="Número de clientes" value={String(data.kpis.customerCount)} />}
            {admin && <Kpi label="Novos clientes" value={String(data.kpis.newCustomers)} />}
          </section>

          {admin && (
            <section className="grid gap-4 xl:grid-cols-2">
              <ChartCard title="Valor das encomendas">
                <TimeLine data={data.orderValueOverTime} />
              </ChartCard>
              <ChartCard title="Pagamentos recebidos">
                <TimeLine data={data.paymentsOverTime} color="#1F7A4D" />
              </ChartCard>
              <ChartCard title="Encomendas por dia">
                <CountBars data={data.ordersPerDay} />
              </ChartCard>
              <ChartCard title="Receita por categoria">
                <AmountBars data={data.revenueByCategory.map((item) => ({ label: item.label, value: toCents(item.value) / 100 }))} />
              </ChartCard>
              <ChartCard title="Produtos mais vendidos">
                <AmountBars data={data.bestSellingProducts.map((item) => ({ label: item.product, value: item.quantity }))} />
              </ChartCard>
              <ChartCard title="Estados das encomendas">
                <StatusPie data={data.statusDistribution} />
              </ChartCard>
              <ChartCard title="Métodos de pagamento">
                <AmountBars data={data.paymentMethodDistribution.map((item) => ({ label: PAYMENT_METHOD_LABEL[item.label as keyof typeof PAYMENT_METHOD_LABEL] ?? item.label, value: toCents(item.value) / 100 }))} />
              </ChartCard>
              <ChartCard title="Horários de recolha mais pedidos">
                <CountBars data={data.busiestPickup.map((item) => ({ date: item.label, count: item.count }))} />
              </ChartCard>
            </section>
          )}

          <section className="grid gap-4 xl:grid-cols-3">
            <OrderList title="Próximas recolhas" orders={data.upcomingPickups} empty="Não há recolhas próximas neste período." />
            <OrderList title="Em atraso" orders={data.overdueOrders} empty="Não há encomendas em atraso." />
            <OrderList title="Encomendas recentes" orders={data.recentOrders} empty="Ainda não há encomendas neste período." />
          </section>

          {admin && (
            <section className="panel p-4">
              <h2 className="mb-3 text-base font-semibold">Pagamentos recentes</h2>
              {data.recentPayments.length === 0 ? <EmptyState title="Sem pagamentos" message="Os pagamentos registados neste período aparecem aqui." /> : (
                <ul className="divide-y divide-line">
                  {data.recentPayments.map((payment) => (
                    <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <span>{formatDateTime(payment.createdAt)} · {PAYMENT_METHOD_LABEL[payment.paymentMethod]}</span>
                      <span className="font-semibold">{payment.transactionType === "REFUND" ? "-" : ""}{formatCurrency(payment.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

async function operationalFallback(from: string, to: string): Promise<DashboardData> {
  const today = lisbonToday();
  const [pending, overdue, delivered, cancelled, recent] = await Promise.all([
    listOrders({ filter: "PENDING", from, to, size: 1 }),
    listOrders({ filter: "OVERDUE", size: 8 }),
    listOrders({ filter: "DELIVERED", from, to, size: 1 }),
    listOrders({ filter: "CANCELLED", from, to, size: 1 }),
    listOrders({ from, to, size: 8, sort: "createdAt,desc" }),
  ]);
  const upcoming = await listOrders({ filter: "UPCOMING", from: today, size: 8 });
  return {
    kpis: {
      orderValue: "0.00",
      amountReceived: "0.00",
      amountOutstanding: "0.00",
      orderCount: recent.total,
      pendingCount: pending.total,
      overdueCount: overdue.total,
      deliveredCount: delivered.total,
      cancelledCount: cancelled.total,
      depositsReceived: "0.00",
      averageOrderValue: "0.00",
      customerCount: 0,
      newCustomers: 0,
    },
    orderValueOverTime: [],
    paymentsOverTime: [],
    ordersPerDay: [],
    revenueByCategory: [],
    bestSellingProducts: [],
    statusDistribution: [],
    paymentMethodDistribution: [],
    busiestPickup: [],
    upcomingPickups: upcoming.items,
    overdueOrders: overdue.items,
    recentOrders: recent.items,
    recentPayments: [],
  };
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "alert" }) {
  return (
    <article className={`panel border-l-4 p-4 ${tone === "alert" ? "border-l-status-red" : "border-l-bordeaux"}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="kpi-value mt-2 text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </article>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="panel p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="h-64">{children}</div>
    </article>
  );
}

function TimeLine({ data, color = "#821C24" }: { data: { date: string; value: string }[]; color?: string }) {
  if (data.length === 0) return <EmptyState title="Sem dados neste período" />;
  const rows = data.map((item) => ({ label: formatDate(item.date), value: toCents(item.value) / 100 }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows}>
        <CartesianGrid stroke="#E4DFD4" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
        <Line type="monotone" dataKey="value" name="Valor" stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function CountBars({ data }: { data: { date: string; count: number }[] }) {
  if (data.length === 0) return <EmptyState title="Sem dados neste período" />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid stroke="#E4DFD4" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Bar dataKey="count" name="Encomendas" fill="#821C24" radius={4} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function AmountBars({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) return <EmptyState title="Sem dados neste período" />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
        <CartesianGrid stroke="#E4DFD4" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12 }} />
        <YAxis type="category" dataKey="label" width={120} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Bar dataKey="value" name="Valor" fill="#C5A059" radius={4} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function StatusPie({ data }: { data: { status: string; count: number }[] }) {
  if (data.length === 0) return <EmptyState title="Sem dados neste período" />;
  const rows = data.map((item) => ({
    name: ORDER_STATUS_LABEL[item.status as keyof typeof ORDER_STATUS_LABEL] ?? item.status,
    count: item.count,
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={rows} dataKey="count" nameKey="name" outerRadius={80}>
          {rows.map((row, index) => <Cell key={row.name} fill={CHART[index % CHART.length]} />)}
        </Pie>
        <Legend />
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}

function OrderList({ title, orders, empty }: { title: string; orders: Order[]; empty: string }) {
  return (
    <article className="panel p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {orders.length === 0 ? <EmptyState title={empty} /> : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-xl border border-line px-3 py-3">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/encomendas/${order.id}`} className="font-semibold text-bordeaux">
                  {order.paperNumber ? `${order.paperNumber} · ${order.orderNumber || `#${order.id}`}` : (order.orderNumber || `#${order.id}`)}
                </Link>
                <StatusBadge status={order.status} overdue={order.overdue} />
              </div>
              <p className="mt-1 text-sm">{order.customerName}</p>
              <p className="text-sm text-muted">{formatDate(order.pickupDateTime)} · {formatTime(order.pickupDateTime)} · {formatCurrency(order.total)}</p>
              <div className="mt-2"><PaymentBadge status={order.paymentStatus} /></div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
