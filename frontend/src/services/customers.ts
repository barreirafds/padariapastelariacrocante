import type { Customer, CustomerProfile, CustomerWrite, FavouriteProduct, MarketingChannel, PageResult } from "@/types";
import { api } from "@/services/api";
import { normalizeCustomer, normalizePage } from "@/services/normalize";
import { listOrders } from "@/services/orders";
import { fromCents, sumCents } from "@/utils/money";
import { normalizePhone } from "@/utils/phone";

const CONSENT = "Consentimento de marketing:";

export function consentFromNotes(notes: string): MarketingChannel[] {
  const line = notes.split("\n").find((item) => item.startsWith(CONSENT));
  if (!line) return [];
  return line
    .slice(CONSENT.length)
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is MarketingChannel => item === "SMS" || item === "EMAIL" || item === "WHATSAPP" || item === "PHONE");
}

export function notesWithoutConsent(notes: string): string {
  return notes.split("\n").filter((line) => !line.startsWith(CONSENT)).join("\n").trim();
}

function notesWithConsent(notes: string, channels: MarketingChannel[]): string {
  const body = notesWithoutConsent(notes);
  if (!channels.length) return body;
  return [body, `${CONSENT} ${channels.join(", ")}`].filter(Boolean).join("\n");
}

export async function listCustomers(params: {
  search?: string;
  marketingConsent?: boolean | "";
  page?: number;
  size?: number;
}): Promise<PageResult<Customer>> {
  const { data } = await api.get("/customers", {
    params: {
      q: params.search || undefined,
      page: params.page ?? 0,
      size: params.marketingConsent === "" || params.marketingConsent == null ? params.size ?? 20 : 200,
    },
  });
  const page = normalizePage(data, normalizeCustomer);
  if (params.marketingConsent === "" || params.marketingConsent == null) return page;
  const items = page.items.filter((customer) => customer.marketingConsent === params.marketingConsent);
  return { ...page, items, total: items.length };
}

export async function lookupCustomers(phone: string): Promise<Customer[]> {
  const needle = normalizePhone(phone);
  if (needle.length < 6) return [];
  const page = await listCustomers({ search: needle, size: 20 });
  return page.items.filter((customer) => {
    const customerPhone = normalizePhone(customer.phone);
    return customerPhone.length > 0 && (customerPhone.includes(needle) || needle.includes(customerPhone));
  });
}

function customerBody(payload: CustomerWrite, existing?: Customer) {
  const channels = payload.marketingChannels ?? existing?.marketingChannels ?? [];
  return {
    name: payload.name,
    phone: payload.phone ?? "",
    email: payload.email ?? existing?.email ?? "",
    nif: payload.nif ?? existing?.nif ?? "",
    address: payload.address ?? existing?.address ?? "",
    notes: notesWithConsent(payload.notes ?? notesWithoutConsent(existing?.notes ?? ""), channels),
    active: payload.active ?? existing?.active ?? true,
  };
}

export async function createCustomer(payload: CustomerWrite): Promise<Customer> {
  const { data } = await api.post("/customers", customerBody(payload));
  return normalizeCustomer(data);
}

export async function updateCustomer(id: number, payload: CustomerWrite): Promise<Customer> {
  const { data: current } = await api.get(`/customers/${id}`);
  const existing = normalizeCustomer(current);
  const { data } = await api.put(`/customers/${id}`, customerBody(payload, existing));
  return normalizeCustomer(data);
}

export async function setCustomerActive(id: number, active: boolean): Promise<Customer> {
  const { data } = await api.patch(`/customers/${id}/active`, { active });
  return normalizeCustomer(data);
}

export async function getCustomerProfile(id: number): Promise<CustomerProfile> {
  const { data } = await api.get(`/customers/${id}`);
  const customer = normalizeCustomer(data);
  const orders = await listOrders({ customerId: id, size: 100, sort: "pickupAt,desc" });
  const payments = orders.items.flatMap((order) => order.payments.map((payment) => ({ ...payment, orderId: payment.orderId || order.id })));
  const favourites = new Map<number, FavouriteProduct>();
  const activeOrders = orders.items.filter((order) => order.status !== "CANCELLED");
  for (const order of activeOrders) {
    for (const item of order.items) {
      const current = favourites.get(item.productId) ?? { productId: item.productId, productName: item.productName, timesOrdered: 0, totalQuantity: 0 };
      current.timesOrdered += 1;
      current.totalQuantity += item.quantity || 0;
      favourites.set(item.productId, current);
    }
  }
  const totalOrderValue = fromCents(sumCents(activeOrders.map((order) => order.total)));
  const totalPaid = fromCents(sumCents(orders.items.map((order) => order.amountPaid)));
  const averageOrderValue = activeOrders.length ? fromCents(Math.round(sumCents(activeOrders.map((order) => order.total)) / activeOrders.length)) : "0.00";
  return {
    ...customer,
    notes: notesWithoutConsent(customer.notes),
    orderCount: orders.total,
    totalOrderValue,
    totalPaid,
    lastOrderAt: orders.items[0]?.pickupDateTime ?? null,
    orders: orders.items,
    payments,
    favourites: [...favourites.values()].sort((left, right) => right.timesOrdered - left.timesOrdered),
    averageOrderValue,
  };
}

export async function updateMarketingConsent(id: number, granted: boolean, channels: MarketingChannel[]): Promise<Customer> {
  const profile = await getCustomerProfile(id);
  return updateCustomer(id, {
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
    nif: profile.nif,
    address: profile.address,
    notes: profile.notes,
    active: profile.active,
    marketingChannels: granted ? channels : [],
  });
}

export async function exportCustomerGdpr(id: number): Promise<Blob> {
  const profile = await getCustomerProfile(id);
  const payload = {
    cliente: {
      id: profile.id,
      nome: profile.name,
      telefone: profile.phone,
      email: profile.email,
      nif: profile.nif,
      morada: profile.address,
      notas: profile.notes,
      ativo: profile.active,
      consentimentoMarketing: profile.marketingChannels,
      criadoEm: profile.createdAt,
    },
    encomendas: profile.orders.map((order) => ({
      numeroPapel: order.paperNumber,
      numero: order.orderNumber,
      levantamento: order.pickupDateTime,
      estado: order.status,
      total: order.total,
      pago: order.amountPaid,
    })),
    pagamentos: profile.payments.map((payment) => ({
      data: payment.createdAt,
      metodo: payment.paymentMethod,
      tipo: payment.transactionType,
      valor: payment.amount,
    })),
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
}

export async function anonymizeCustomer(id: number): Promise<void> {
  await updateCustomer(id, {
    name: "Cliente anonimizado",
    phone: "",
    email: "",
    nif: "",
    address: "",
    notes: "Dados pessoais removidos a pedido.",
    active: false,
    marketingChannels: [],
  });
}

export async function exportCustomersCsv(): Promise<Blob> {
  const response = await api.get<string>("/customers/export", { responseType: "text" });
  return new Blob([response.data], { type: "text/csv;charset=utf-8" });
}
