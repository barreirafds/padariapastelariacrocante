import type { DashboardData, Order, PaymentMethod } from "@/types";
import { api } from "@/services/api";
import { normalizeCustomer, normalizePage } from "@/services/normalize";
import { listOrders } from "@/services/orders";
import { lisbonToday } from "@/utils/dates";
import { PAYMENT_METHOD_LABEL } from "@/utils/labels";
import { fromCents, sumCents, toCents } from "@/utils/money";

export async function getDashboard(from: string, to: string): Promise<DashboardData> {
  const today = lisbonToday();
  const [orders, customers] = await Promise.all([
    loadOrders(from, to),
    loadCustomers(from, to),
    from === today && to === today ? api.get("/dashboard").catch(() => null) : Promise.resolve(null),
  ]);
  return compose(orders, customers);
}

async function loadOrders(from: string, to: string): Promise<Order[]> {
  const orders: Order[] = [];
  let page = 0;
  let total = 1;
  while (orders.length < total && page < 20) {
    const result = await listOrders({ from, to, page, size: 100, sort: "pickupAt,asc" });
    total = result.total;
    orders.push(...result.items);
    if (!result.items.length) break;
    page += 1;
  }
  return orders;
}

async function loadCustomers(from: string, to: string): Promise<{ total: number; created: number }> {
  try {
    const created: { createdAt: string }[] = [];
    let page = 0;
    let total = 1;
    while (created.length < total && page < 10) {
      const { data } = await api.get("/customers", { params: { page, size: 100 } });
      const result = normalizePage(data, normalizeCustomer);
      total = result.total;
      created.push(...result.items);
      if (!result.items.length) break;
      page += 1;
    }
    const inRange = created.filter((customer) => {
      const day = customer.createdAt.slice(0, 10);
      return day >= from && day <= to;
    }).length;
    return { total, created: inRange };
  } catch {
    return { total: 0, created: 0 };
  }
}

function compose(orders: Order[], customers: { total: number; created: number }): DashboardData {
  const active = orders.filter((order) => order.status !== "CANCELLED");
  const revenue = fromCents(sumCents(active.map((order) => order.total)));
  const received = fromCents(sumCents(orders.map((order) => order.amountPaid)));
  const outstanding = fromCents(orders.reduce((total, order) => total + toCents(order.outstanding), 0));
  const deposits = fromCents(orders.reduce((total, order) => {
    const required = toCents(order.requiredDeposit);
    if (required <= 0) return total;
    return total + Math.min(required, toCents(order.amountPaid));
  }, 0));
  const byDate = new Map<string, { value: number; count: number }>();
  const paymentsByDate = new Map<string, number>();
  const categories = new Map<string, number>();
  const products = new Map<string, { quantity: number; value: number }>();
  const statuses = new Map<string, number>();
  const methods = new Map<string, { value: number; count: number }>();
  const hours = new Map<string, number>();
  const recentPayments = orders.flatMap((order) => order.payments.map((payment) => ({ ...payment, orderId: payment.orderId || order.id })));

  for (const order of orders) {
    const day = order.pickupDateTime.slice(0, 10) || "—";
    const bucket = byDate.get(day) ?? { value: 0, count: 0 };
    bucket.count += 1;
    if (order.status !== "CANCELLED") bucket.value += toCents(order.total);
    byDate.set(day, bucket);
    statuses.set(order.status, (statuses.get(order.status) ?? 0) + 1);
    const hour = order.pickupDateTime.length >= 13 ? `${order.pickupDateTime.slice(11, 13)}:00` : "";
    if (hour) hours.set(hour, (hours.get(hour) ?? 0) + 1);
    if (order.status === "CANCELLED") continue;
    for (const item of order.items) {
      const label = item.categoryName || "Sem categoria";
      categories.set(label, (categories.get(label) ?? 0) + toCents(item.subtotal));
      const product = products.get(item.productName) ?? { quantity: 0, value: 0 };
      product.quantity += item.quantity || 0;
      product.value += toCents(item.subtotal);
      products.set(item.productName, product);
    }
  }
  for (const payment of recentPayments) {
    const day = payment.createdAt.slice(0, 10) || "—";
    const signed = toCents(payment.amount) * (payment.transactionType === "REFUND" ? -1 : 1);
    paymentsByDate.set(day, (paymentsByDate.get(day) ?? 0) + signed);
    const label = PAYMENT_METHOD_LABEL[payment.paymentMethod as PaymentMethod] ?? payment.paymentMethod;
    const method = methods.get(label) ?? { value: 0, count: 0 };
    method.value += signed;
    method.count += 1;
    methods.set(label, method);
  }

  const distinctCustomers = new Set(orders.map((order) => order.customerId ?? order.customerPhone).filter(Boolean)).size;
  const counted = active.length;

  return {
    kpis: {
      orderValue: revenue,
      amountReceived: received,
      amountOutstanding: outstanding,
      orderCount: orders.length,
      pendingCount: orders.filter((order) => order.status === "PENDING").length,
      overdueCount: orders.filter((order) => order.overdue).length,
      deliveredCount: orders.filter((order) => order.status === "DELIVERED").length,
      cancelledCount: orders.filter((order) => order.status === "CANCELLED").length,
      depositsReceived: deposits,
      averageOrderValue: counted ? fromCents(Math.round(sumCents(active.map((order) => order.total)) / counted)) : "0.00",
      customerCount: customers.total || distinctCustomers,
      newCustomers: customers.created,
    },
    orderValueOverTime: [...byDate.entries()].sort().map(([date, row]) => ({ date, value: fromCents(row.value) })),
    paymentsOverTime: [...paymentsByDate.entries()].sort().map(([date, value]) => ({ date, value: fromCents(value) })),
    ordersPerDay: [...byDate.entries()].sort().map(([date, row]) => ({ date, count: row.count })),
    revenueByCategory: [...categories.entries()].map(([label, value]) => ({ label, value: fromCents(value) })),
    bestSellingProducts: [...products.entries()]
      .sort((left, right) => right[1].quantity - left[1].quantity)
      .slice(0, 8)
      .map(([product, row]) => ({ product, quantity: row.quantity, value: fromCents(row.value) })),
    statusDistribution: [...statuses.entries()].map(([status, count]) => ({ status, count })),
    paymentMethodDistribution: [...methods.entries()].map(([label, row]) => ({ label, value: fromCents(row.value), count: row.count })),
    busiestPickup: [...hours.entries()].sort().map(([label, count]) => ({ label, count })),
    upcomingPickups: orders
      .filter((order) => order.status !== "DELIVERED" && order.status !== "CANCELLED")
      .sort((left, right) => left.pickupDateTime.localeCompare(right.pickupDateTime))
      .slice(0, 8),
    overdueOrders: orders.filter((order) => order.overdue && order.status !== "DELIVERED" && order.status !== "CANCELLED").slice(0, 8),
    recentOrders: [...orders].sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 8),
    recentPayments: recentPayments.sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 8),
  };
}
