import type { Order, OrderItem, OrderQuery, OrderStatus, OrderWrite, PaymentMethod } from "@/types";
import { api } from "@/services/api";
import { normalizeOrder, normalizePage } from "@/services/normalize";
import { addCalendarDays, lisbonToday, timeInRange } from "@/utils/dates";

export interface ApiOrderItem {
  productId: number;
  quantity: number | null;
  weightKg: string | null;
  notes: string | null;
}

export interface ApiOrderBody {
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  pickupAt: string;
  notes?: string | null;
  version?: number;
  items: ApiOrderItem[];
}

function mapSort(sort?: string) {
  const value = (sort || "pickupAt,asc").replace("pickupDateTime", "pickupAt");
  const [field, direction = "asc"] = value.split(",");
  if (!["pickupAt", "createdAt", "total"].includes(field)) return "pickupAt,asc";
  return `${field},${direction}`;
}

function listParams(query: OrderQuery) {
  const today = lisbonToday();
  const params: Record<string, string | number | boolean | undefined> = {
    q: query.q || undefined,
    paymentStatus: query.paymentStatus || undefined,
    customerId: query.customerId || undefined,
    page: query.page ?? 0,
    size: query.size ?? 20,
    sort: mapSort(query.sort),
  };
  let from = query.from || "";
  let to = query.to || "";
  switch (query.filter) {
    case "TODAY":
      from = today;
      to = today;
      break;
    case "TOMORROW":
      from = addCalendarDays(today, 1);
      to = from;
      break;
    case "UPCOMING":
      from = from || today;
      break;
    case "PENDING":
      params.status = "PENDING";
      break;
    case "IN_PREPARATION":
      params.status = "IN_PREPARATION";
      break;
    case "READY":
      params.status = "READY";
      break;
    case "DELIVERED":
      params.status = "DELIVERED";
      break;
    case "CANCELLED":
      params.status = "CANCELLED";
      break;
    case "OVERDUE":
      params.overdue = true;
      break;
    default:
      break;
  }
  if (from) params.from = from;
  if (to) params.to = to;
  return params;
}

export async function listOrders(query: OrderQuery) {
  const narrowed = Boolean(query.productId || query.pickupTimeFrom || query.pickupTimeTo);
  const params = listParams(query);
  if (narrowed) {
    params.page = 0;
    params.size = 200;
  }
  const { data } = await api.get("/orders", { params });
  const page = normalizePage(data, (row) => normalizeOrder(row));
  if (!narrowed) return page;
  const items = page.items.filter((order) => {
    const matchesProduct = !query.productId || order.items.some((item) => item.productId === query.productId);
    const time = order.pickupDateTime.slice(11, 16);
    return matchesProduct && timeInRange(time, query.pickupTimeFrom, query.pickupTimeTo);
  });
  return { ...page, items, total: items.length };
}

export async function getOrder(id: number): Promise<Order> {
  const { data } = await api.get(`/orders/${id}`);
  return normalizeOrder(data);
}

export async function createOrder(payload: ApiOrderBody): Promise<Order> {
  const { data } = await api.post("/orders", {
    customerId: payload.customerId ?? null,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    pickupAt: payload.pickupAt,
    notes: payload.notes ?? null,
    items: payload.items,
  });
  return normalizeOrder(data);
}

export async function updateOrder(id: number, payload: ApiOrderBody): Promise<Order> {
  const { data } = await api.put(`/orders/${id}`, {
    customerId: payload.customerId ?? null,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    pickupAt: payload.pickupAt,
    notes: payload.notes ?? null,
    version: payload.version,
    items: payload.items,
  });
  return normalizeOrder(data);
}

export function apiItemFromOrderItem(item: OrderItem): ApiOrderItem {
  const notes = item.notes.trim();
  const withQuantity = item.quantity > 0 && item.pricingType !== "UNIT"
    ? [item.quantity ? `Quantidade: ${item.quantity}` : "", notes].filter(Boolean).join(". ")
    : notes;
  if (item.pricingType === "UNIT") {
    return { productId: item.productId, quantity: item.quantity, weightKg: null, notes: notes || null };
  }
  if (item.pricingType === "WEIGHT") {
    return { productId: item.productId, quantity: null, weightKg: item.estimatedWeight, notes: item.quantity > 1 ? withQuantity || null : notes || null };
  }
  const threshold = item.hybridThreshold ?? 5;
  if (item.estimatedWeight && item.quantity >= threshold) {
    return { productId: item.productId, quantity: item.quantity, weightKg: item.estimatedWeight, notes: notes || null };
  }
  if (item.estimatedWeight) {
    return { productId: item.productId, quantity: null, weightKg: item.estimatedWeight, notes: withQuantity || null };
  }
  return { productId: item.productId, quantity: item.quantity, weightKg: null, notes: notes || null };
}

export async function duplicateOrder(id: number): Promise<Order> {
  const order = await getOrder(id);
  return createOrder({
    customerId: order.customerId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    pickupAt: order.pickupDateTime,
    notes: order.notes || null,
    items: order.items.map(apiItemFromOrderItem),
  });
}

export async function cancelOrder(id: number, reason: string): Promise<Order> {
  const order = await getOrder(id);
  const notes = [order.notes, reason ? `Cancelamento: ${reason}` : ""].filter(Boolean).join("\n");
  const updated = await updateOrder(id, {
    customerId: order.customerId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    pickupAt: order.pickupDateTime,
    notes,
    version: order.version,
    items: order.items.map(apiItemFromOrderItem),
  });
  return updateOrderStatus(updated.id, "CANCELLED", updated.version);
}

export async function updateOrderStatus(id: number, status: OrderStatus, version: number): Promise<Order> {
  const { data } = await api.patch(`/orders/${id}/status`, { status, version });
  return normalizeOrder(data);
}

export async function registerPayment(orderId: number, payload: { amount: string; method: PaymentMethod; notes?: string | null; version: number }): Promise<Order> {
  const { data } = await api.post(`/orders/${orderId}/payments`, payload);
  return normalizeOrder(data);
}

export async function refundOrder(orderId: number, payload: { amount: string; method: PaymentMethod; notes?: string | null; version: number }): Promise<Order> {
  const { data } = await api.post(`/orders/${orderId}/refunds`, payload);
  return normalizeOrder(data);
}

export type { OrderWrite };
