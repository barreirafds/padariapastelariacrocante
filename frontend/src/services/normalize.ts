import { paperNumberFromNotes } from "@/utils/paperNumber";
import type {
  AppSettings,
  AuditLog,
  Category,
  Customer,
  CustomerProfile,
  DashboardData,
  FavouriteProduct,
  MarketingChannel,
  MarketingConsent,
  Order,
  OrderItem,
  OrderStatus,
  PageResult,
  Payment,
  PaymentMethod,
  PaymentStatus,
  PriceHistoryEntry,
  PricingType,
  PrintFormat,
  Product,
  ProductionAggregate,
  ProductionDay,
  ProductionLine,
  ReportResult,
  Role,
  TransactionType,
  User,
} from "@/types";
import { isOverdue } from "@/utils/dates";
import { fromCents, sumCents, toCents } from "@/utils/money";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value.replace(",", ".")))) {
    return Number(value.replace(",", "."));
  }
  return fallback;
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function money(value: unknown, fallback = "0.00"): string {
  if (value == null || value === "") return fallback;
  return fromCents(toCents(value as string | number));
}

function nullableMoney(value: unknown): string | null {
  if (value == null || value === "") return null;
  return fromCents(toCents(value as string | number));
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null && record[key] !== "") return record[key];
  }
  return undefined;
}

export function normalizePage<T>(data: unknown, map: (row: unknown) => T): PageResult<T> {
  if (Array.isArray(data)) {
    const items = data.map(map);
    return { items, total: items.length, page: 0, size: items.length || 20 };
  }
  const record = asRecord(data);
  const content = record.content ?? record.items ?? record.results ?? record.data ?? record.rows;
  const rows = Array.isArray(content) ? content : [];
  return {
    items: rows.map(map),
    total: num(record.totalElements ?? record.total ?? record.totalCount, rows.length),
    page: num(record.number ?? record.page, 0),
    size: num(record.size ?? record.pageSize, rows.length || 20),
  };
}

export function normalizeRole(value: unknown): Role {
  const role = str(value).toUpperCase().replace("ROLE_", "");
  if (role.includes("ADMIN")) return "ADMIN";
  return "EMPLOYEE";
}

export function normalizeUser(data: unknown): User {
  const record = asRecord(data);
  return {
    id: num(record.id),
    name: str(pick(record, ["name", "fullName"])),
    username: str(pick(record, ["username", "userName"])),
    email: str(record.email),
    role: normalizeRole(record.role ?? record.userRole),
    active: record.active === undefined ? true : bool(record.active, true),
    createdAt: str(record.createdAt),
    updatedAt: str(record.updatedAt),
  };
}

export function normalizeCategory(data: unknown): Category {
  const record = asRecord(data);
  return {
    id: num(record.id),
    name: str(record.name),
    active: record.active === undefined ? true : bool(record.active, true),
  };
}

function normalizePricingType(value: unknown): PricingType {
  const type = str(value).toUpperCase();
  if (type.includes("HYBRID")) return "HYBRID";
  if (type.includes("UNIT")) return "UNIT";
  return "WEIGHT";
}

export function normalizeProduct(data: unknown): Product {
  const record = asRecord(data);
  const category = asRecord(record.category);
  return {
    id: num(record.id),
    name: str(record.name),
    description: str(record.description),
    categoryId: record.categoryId == null && category.id == null ? null : num(record.categoryId ?? category.id),
    categoryName: typeof record.category === "string"
      ? record.category
      : str(record.categoryName ?? category.name),
    pricingType: normalizePricingType(record.pricingType),
    pricePerKg: nullableMoney(record.pricePerKg),
    pricePerUnit: nullableMoney(record.pricePerUnit ?? record.unitPrice),
    hybridThreshold: record.hybridThreshold == null ? (normalizePricingType(record.pricingType) === "HYBRID" ? 5 : null) : num(record.hybridThreshold, 5),
    active: record.active === undefined ? true : bool(record.active, true),
    imageUrl: record.imageUrl == null ? null : str(record.imageUrl),
    createdAt: str(record.createdAt),
    updatedAt: str(record.updatedAt),
  };
}

export function normalizePriceHistory(data: unknown): PriceHistoryEntry {
  const record = asRecord(data);
  const changedBy = isRecord(record.changedBy) ? str(record.changedBy.name ?? record.changedBy.username) : str(record.changedBy ?? record.changedByName);
  return {
    id: num(record.id),
    productId: num(record.productId),
    previousPricePerKg: nullableMoney(record.previousPricePerKg),
    newPricePerKg: nullableMoney(record.newPricePerKg),
    previousPricePerUnit: nullableMoney(record.previousPricePerUnit),
    newPricePerUnit: nullableMoney(record.newPricePerUnit),
    changedBy: changedBy || "-",
    changedAt: str(record.changedAt ?? record.createdAt),
  };
}

const CHANNELS: MarketingChannel[] = ["SMS", "EMAIL", "WHATSAPP", "PHONE"];

function normalizeChannel(value: unknown): MarketingChannel | null {
  const channel = str(value).toUpperCase();
  if (channel === "WHATSAPP" || channel === "WHATS_APP") return "WHATSAPP";
  if ((CHANNELS as string[]).includes(channel)) return channel as MarketingChannel;
  return null;
}

function normalizeConsent(data: unknown): MarketingConsent | null {
  const record = asRecord(data);
  const channel = normalizeChannel(record.channel);
  if (!channel) return null;
  return {
    channel,
    consentGranted: bool(record.consentGranted ?? record.granted, false),
    consentDate: record.consentDate == null ? null : str(record.consentDate),
    revokedAt: record.revokedAt == null ? null : str(record.revokedAt),
  };
}

export function normalizeCustomer(data: unknown): Customer {
  const record = asRecord(data);
  const consentRows = Array.isArray(record.consents)
    ? record.consents
    : Array.isArray(record.marketingConsents)
      ? record.marketingConsents
      : [];
  const consents = consentRows.map(normalizeConsent).filter((item): item is MarketingConsent => item != null);
  const channelsFromList = Array.isArray(record.marketingChannels)
    ? record.marketingChannels.map(normalizeChannel).filter((item): item is MarketingChannel => item != null)
    : consents.filter((item) => item.consentGranted && !item.revokedAt).map((item) => item.channel);
  const notedConsent = str(record.notes).split("\n").find((line) => line.startsWith("Consentimento de marketing:"));
  const notedChannels = notedConsent
    ? notedConsent.replace("Consentimento de marketing:", "").split(",").map((item) => item.trim()).filter((item): item is MarketingChannel => item === "SMS" || item === "EMAIL" || item === "WHATSAPP" || item === "PHONE")
    : [];
  const marketingChannelsResolved = channelsFromList.length ? channelsFromList : notedChannels;
  const marketingConsent = record.marketingConsent == null
    ? marketingChannelsResolved.length > 0 || consents.some((item) => item.consentGranted && !item.revokedAt)
    : bool(record.marketingConsent);
  return {
    id: num(record.id),
    name: str(record.name ?? record.fullName),
    phone: str(record.phone ?? record.telephone),
    email: str(record.email),
    nif: str(record.nif),
    address: str(record.address),
    active: record.active == null ? true : bool(record.active, true),
    birthday: record.birthday == null ? null : str(record.birthday),
    notes: str(record.notes),
    createdAt: str(record.createdAt),
    updatedAt: str(record.updatedAt),
    lastOrderAt: pick(record, ["lastOrderAt", "lastOrderDate"]) == null ? null : str(pick(record, ["lastOrderAt", "lastOrderDate"])),
    orderCount: num(record.orderCount),
    totalOrderValue: money(pick(record, ["totalOrderValue", "totalSpent", "totalValue"]), "0.00"),
    totalPaid: money(pick(record, ["totalPaid", "amountPaid"]), "0.00"),
    marketingConsent,
    marketingConsentDate: record.marketingConsentDate == null ? consents.find((item) => item.consentDate)?.consentDate ?? null : str(record.marketingConsentDate),
    marketingChannels: marketingChannelsResolved,
    consents,
  };
}

function normalizeOrderStatus(value: unknown): OrderStatus {
  const status = str(value).toUpperCase().replace(/\s+/g, "_");
  if (status.includes("CANCEL")) return "CANCELLED";
  if (status.includes("DELIVER")) return "DELIVERED";
  if (status.includes("READY") || status === "PRONTA") return "READY";
  if (status.includes("PREP")) return "IN_PREPARATION";
  if (status.includes("PENDING") || status === "PENDENTE") return "PENDING";
  return "PENDING";
}

function normalizePaymentStatus(value: unknown): PaymentStatus {
  const status = str(value).toUpperCase().replace(/[\s-]+/g, "_");
  if (status === "PARTIALLY_PAID" || status.includes("PARTIAL") || status.includes("PARCIAL")) {
    return "PARTIALLY_PAID";
  }
  if (status === "UNPAID" || status === "NAO_PAGO" || status === "NÃO_PAGO" || status.includes("UNPAID") || status.includes("NAO_PAGO")) {
    return "UNPAID";
  }
  if (status === "PAID" || status === "PAGO") return "PAID";
  return "UNPAID";
}

function normalizePaymentMethod(value: unknown): PaymentMethod {
  const method = str(value).toUpperCase();
  if (method.includes("MB_WAY") || method.includes("MBWAY")) return "MB_WAY";
  if (method.includes("MULTI")) return "MULTIBANCO";
  if (method.includes("TRANSFER") || method.includes("BANK")) return "BANK_TRANSFER";
  if (method.includes("OTHER") || method.includes("OUTRO")) return "OTHER";
  return "CASH";
}

function normalizeTransaction(value: unknown, amount: string): TransactionType {
  const type = str(value).toUpperCase();
  if (type.includes("REFUND") || type.includes("REEMBOL")) return "REFUND";
  if (toCents(amount) < 0) return "REFUND";
  return "PAYMENT";
}

export function normalizePayment(data: unknown): Payment {
  const record = asRecord(data);
  const amount = money(record.amount);
  const registered = isRecord(record.registeredBy)
    ? str(record.registeredBy.name ?? record.registeredBy.username)
    : str(record.registeredByName ?? record.createdByName ?? record.registeredBy);
  return {
    id: num(record.id),
    orderId: num(record.orderId),
    amount: fromCents(Math.abs(toCents(amount))),
    transactionType: normalizeTransaction(record.transactionType ?? record.type, amount),
    paymentMethod: normalizePaymentMethod(record.paymentMethod ?? record.method),
    notes: str(record.notes),
    registeredByName: registered || "-",
    createdAt: str(record.createdAt ?? record.paymentDate),
  };
}

export function normalizeOrderItem(data: unknown): OrderItem {
  const record = asRecord(data);
  const pricingType = normalizePricingType(record.pricingType ?? record.pricingTypeSnapshot);
  const estimatedSubtotal = money(pick(record, ["estimatedSubtotal", "lineTotal", "subtotal"]), "0.00");
  const finalSubtotal = nullableMoney(record.finalSubtotal);
  const notedQuantity = str(record.notes).match(/Quantidade:\s*(\d+(?:[.,]\d+)?)/);
  const hasWeight = record.weightKg != null && record.weightKg !== "";
  const quantity = record.quantity == null || record.quantity === ""
    ? (notedQuantity ? num(notedQuantity[1]) : (hasWeight ? 1 : 0))
    : num(record.quantity);
  return {
    id: num(record.id),
    productId: num(record.productId),
    productName: str(pick(record, ["productName", "productNameSnapshot", "name"])),
    categoryName: typeof record.category === "string" ? record.category : str(pick(record, ["categoryName", "categorySnapshot"])),
    pricingType,
    quantity,
    estimatedWeight: (() => {
      const weight = pick(record, ["estimatedWeight", "weightKg", "finalWeight"]);
      return weight == null || weight === "" ? null : str(weight);
    })(),
    finalWeight: record.finalWeight == null || record.finalWeight === "" ? null : str(record.finalWeight),
    pricePerUnit: nullableMoney(record.pricePerUnit ?? record.unitPrice),
    pricePerKg: nullableMoney(record.pricePerKg),
    hybridThreshold: record.hybridThreshold == null ? (pricingType === "HYBRID" ? 5 : null) : num(record.hybridThreshold, 5),
    estimatedSubtotal,
    finalSubtotal,
    subtotal: finalSubtotal ?? estimatedSubtotal,
    notes: str(record.notes).replace(/^Quantidade:\s*\d+(?:[.,]\d+)?\.?\s*/, ""),
  };
}

function netPaid(payments: Payment[], explicit: unknown): string {
  if (explicit != null && explicit !== "") return money(explicit);
  const cents = payments.reduce((total, payment) => {
    const amount = toCents(payment.amount);
    return total + (payment.transactionType === "REFUND" ? -amount : amount);
  }, 0);
  return fromCents(cents);
}

export function normalizeOrder(data: unknown, overdueMinutes = 30): Order {
  const record = asRecord(data);
  const customer = asRecord(record.customer);
  const items = Array.isArray(record.items) ? record.items.map(normalizeOrderItem) : Array.isArray(record.orderItems) ? record.orderItems.map(normalizeOrderItem) : [];
  const payments = Array.isArray(record.payments) ? record.payments.map(normalizePayment) : [];
  const status = normalizeOrderStatus(record.status);
  const estimatedTotal = money(pick(record, ["estimatedTotal", "subtotal", "estimatedValue"]), items.length ? fromCents(sumCents(items.map((item) => item.estimatedSubtotal))) : "0.00");
  const finalTotal = nullableMoney(record.finalTotal ?? record.finalValue);
  const total = money(pick(record, ["total", "displayTotal"]), finalTotal ?? estimatedTotal);
  const totalIsEstimated = record.total != null
    ? false
    : record.totalIsEstimated == null
      ? finalTotal == null
      : bool(record.totalIsEstimated, finalTotal == null);
  const amountPaid = netPaid(payments, pick(record, ["amountPaid", "paidAmount", "totalPaid"]));
  const outstandingExplicit = pick(record, ["outstanding", "outstandingAmount", "amountDue", "balance"]);
  const diff = toCents(total) - toCents(amountPaid);
  const outstanding = outstandingExplicit != null ? money(outstandingExplicit) : fromCents(Math.max(diff, 0));
  const refundDue = pick(record, ["refundDue", "amountToRefund"]) != null
    ? money(pick(record, ["refundDue", "amountToRefund"]))
    : fromCents(Math.max(-diff, 0));
  const requiredDeposit = money(pick(record, ["requiredDeposit", "depositAmount"]), record.depositRequired === false ? "0.00" : "0.00");
  const pickupDateTime = str(pick(record, ["pickupDateTime", "pickupAt"]));
  const overdue = record.overdue == null && record.isOverdue == null
    ? isOverdue(pickupDateTime, status, overdueMinutes)
    : bool(record.overdue ?? record.isOverdue);
  const createdBy = isRecord(record.createdBy) ? str(record.createdBy.name ?? record.createdBy.username) : str(record.createdByName ?? record.createdBy);
  const depositWarning = toCents(requiredDeposit) > 0 && toCents(amountPaid) < toCents(requiredDeposit) && status !== "CANCELLED";
  const notes = str(record.notes);
  return {
    id: num(record.id),
    orderNumber: str(pick(record, ["orderNumber", "reference", "number"])),
    paperNumber: str(record.paperNumber) || paperNumberFromNotes(notes),
    customerId: record.customerId == null && customer.id == null ? null : num(record.customerId ?? customer.id),
    customerName: str(pick(record, ["customerName", "customerNameSnapshot"]) || customer.name),
    customerPhone: str(pick(record, ["customerPhone", "customerPhoneSnapshot", "phone"]) || customer.phone),
    customerEmail: str(record.customerEmail ?? customer.email),
    pickupDateTime,
    status,
    paymentStatus: normalizePaymentStatus(record.paymentStatus),
    overdue,
    estimatedTotal,
    finalTotal,
    total,
    totalIsEstimated,
    requiredDeposit,
    amountPaid,
    outstanding,
    refundDue,
    depositWarning,
    notes,
    createdByName: createdBy || "-",
    createdAt: str(record.createdAt),
    updatedAt: str(record.updatedAt),
    deliveredAt: record.deliveredAt == null ? null : str(record.deliveredAt),
    cancelledAt: record.cancelledAt == null ? null : str(record.cancelledAt),
    cancellationReason: str(record.cancellationReason),
    version: num(record.version),
    items,
    payments,
  };
}

export function normalizeFavourite(data: unknown): FavouriteProduct {
  const record = asRecord(data);
  return {
    productId: num(record.productId ?? record.id),
    productName: str(record.productName ?? record.name),
    timesOrdered: num(record.timesOrdered ?? record.count),
    totalQuantity: num(record.totalQuantity ?? record.quantity),
  };
}

export function normalizeProfile(data: unknown): CustomerProfile {
  const customer = normalizeCustomer(data);
  const record = asRecord(data);
  const orders = Array.isArray(record.orders) ? record.orders.map((item) => normalizeOrder(item)) : [];
  const payments = Array.isArray(record.payments) ? record.payments.map(normalizePayment) : [];
  const favouriteSource = record.favourites ?? record.favoriteProducts ?? record.favouriteProducts ?? [];
  const favourites = Array.isArray(favouriteSource) ? favouriteSource.map(normalizeFavourite) : [];
  const average = orders.length
    ? fromCents(Math.round(sumCents(orders.map((order) => order.total)) / orders.length))
    : money(record.averageOrderValue, "0.00");
  return {
    ...customer,
    orderCount: customer.orderCount || orders.length,
    orders,
    payments,
    favourites,
    averageOrderValue: record.averageOrderValue == null ? average : money(record.averageOrderValue),
  };
}

function normalizePrintFormat(value: unknown): PrintFormat {
  const format = str(value).toUpperCase();
  if (format.includes("58")) return "MM58";
  if (format.includes("A4")) return "A4";
  return "MM80";
}

export const EMPTY_SETTINGS: AppSettings = {
  businessName: "Pastelaria Crocante",
  taxNumber: "507184122",
  telephone: "214 445 900",
  mobile: "960 097 264",
  email: "",
  address: "",
  logoUrl: null,
  slogan: "A diferença da Qualidade",
  depositThreshold: "50.00",
  depositPercentage: "50",
  overdueMinutes: 30,
  receiptFooter: "Obrigado pela sua preferência!",
  timezone: "Europe/Lisbon",
  orderNumberPrefix: "ENC",
  defaultOrderStatus: "PENDING",
  printFormat: "MM80",
  showLogoOnReceipt: true,
  enableCustomerCopy: true,
  enableInternalCopy: false,
  enableProductionCopy: true,
  language: "pt-PT",
  theme: "light",
  seasonalPeriodEnabled: false,
  seasonalPeriodStart: "12-02",
  seasonalPeriodEnd: "12-21",
};

export function normalizeSettings(data: unknown): AppSettings {
  const record = asRecord(data);
  const nested = asRecord(record.settings ?? record.business ?? record);
  const source = Object.keys(nested).length ? { ...record, ...nested } : record;
  return {
    businessName: str(pick(source, ["businessName", "name"]), EMPTY_SETTINGS.businessName),
    taxNumber: str(pick(source, ["taxNumber", "nif"]), EMPTY_SETTINGS.taxNumber),
    telephone: str(pick(source, ["telephone", "phone"]), EMPTY_SETTINGS.telephone),
    mobile: str(pick(source, ["mobile", "mobilePhone", "whatsapp"]), EMPTY_SETTINGS.mobile),
    email: str(source.email),
    address: str(source.address),
    logoUrl: source.logoUrl == null || source.logoUrl === "" ? null : str(source.logoUrl),
    slogan: str(source.slogan, EMPTY_SETTINGS.slogan),
    depositThreshold: money(pick(source, ["depositThreshold", "mandatoryDepositThreshold"]), EMPTY_SETTINGS.depositThreshold),
    depositPercentage: str(pick(source, ["depositPercentage", "depositPercent"]), EMPTY_SETTINGS.depositPercentage),
    overdueMinutes: num(pick(source, ["overdueMinutes", "overdueThresholdMinutes"]), 30),
    receiptFooter: str(pick(source, ["receiptFooter", "footer"]), EMPTY_SETTINGS.receiptFooter),
    timezone: str(source.timezone, "Europe/Lisbon"),
    orderNumberPrefix: str(pick(source, ["orderNumberPrefix", "orderPrefix"]), "ENC"),
    defaultOrderStatus: normalizeOrderStatus(source.defaultOrderStatus ?? "PENDING"),
    printFormat: normalizePrintFormat(pick(source, ["printFormat", "defaultPrintFormat"])),
    showLogoOnReceipt: source.showLogoOnReceipt == null ? true : bool(source.showLogoOnReceipt, true),
    enableCustomerCopy: source.enableCustomerCopy == null ? true : bool(source.enableCustomerCopy ?? source.customerCopy, true),
    enableInternalCopy: source.enableInternalCopy == null ? false : bool(source.enableInternalCopy ?? source.internalCopy, false),
    enableProductionCopy: source.enableProductionCopy == null ? true : bool(source.enableProductionCopy ?? source.productionCopy, true),
    language: "pt-PT",
    theme: str(source.theme, "light") === "dark" ? "dark" : "light",
    seasonalPeriodEnabled: bool(
      pick(source, ["seasonalPeriodEnabled", "seasonalOrdersEnabled", "orderPeriodEnabled"]),
      true,
    ),
    seasonalPeriodStart: seasonalPeriodLabel(
      source,
      ["seasonalPeriodStart", "orderPeriodStart"],
      "seasonalStartMonth",
      "seasonalStartDay",
      "12-02",
    ),
    seasonalPeriodEnd: seasonalPeriodLabel(
      source,
      ["seasonalPeriodEnd", "orderPeriodEnd"],
      "seasonalEndMonth",
      "seasonalEndDay",
      "12-21",
    ),
  };
}

function seasonalPeriodLabel(
  source: Record<string, unknown>,
  keys: string[],
  monthKey: string,
  dayKey: string,
  fallback: string,
): string {
  const direct = pick(source, keys);
  if (direct != null && str(direct).trim() !== "") return str(direct);
  const month = num(source[monthKey], 0);
  const day = num(source[dayKey], 0);
  if (month >= 1 && day >= 1) {
    return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  return fallback;
}

function series(data: unknown, valueKey: string): { date: string; value: string }[] {
  if (!Array.isArray(data)) return [];
  return data.map((item) => {
    const record = asRecord(item);
    return {
      date: str(record.date ?? record.label ?? record.day),
      value: money(record[valueKey] ?? record.value ?? record.amount ?? record.total, "0.00"),
    };
  });
}

export function normalizeDashboard(data: unknown): DashboardData {
  const record = asRecord(data);
  const kpis = asRecord(record.kpis ?? record.summary ?? record);
  const upcoming = record.upcomingPickups ?? record.upcoming ?? record.upcomingOrders ?? [];
  const overdue = record.overdueOrders ?? record.overdue ?? [];
  const recent = record.recentOrders ?? record.recent ?? [];
  const payments = record.recentPayments ?? [];
  return {
    kpis: {
      orderValue: money(pick(kpis, ["orderValue", "totalOrderValue", "totalValue"]), "0.00"),
      amountReceived: money(pick(kpis, ["amountReceived", "totalReceived", "paymentsReceived"]), "0.00"),
      amountOutstanding: money(pick(kpis, ["amountOutstanding", "outstanding", "totalOutstanding"]), "0.00"),
      orderCount: num(pick(kpis, ["orderCount", "totalOrders"])),
      pendingCount: num(pick(kpis, ["pendingCount", "pendingOrders"])),
      overdueCount: num(pick(kpis, ["overdueCount", "overdueOrders"])),
      deliveredCount: num(pick(kpis, ["deliveredCount", "deliveredOrders"])),
      cancelledCount: num(pick(kpis, ["cancelledCount", "cancelledOrders"])),
      depositsReceived: money(pick(kpis, ["depositsReceived", "depositTotal"]), "0.00"),
      averageOrderValue: money(pick(kpis, ["averageOrderValue", "averageValue"]), "0.00"),
      customerCount: num(pick(kpis, ["customerCount", "customers"])),
      newCustomers: num(pick(kpis, ["newCustomers", "newCustomerCount"])),
    },
    orderValueOverTime: series(record.orderValueOverTime ?? record.revenueOverTime, "value"),
    paymentsOverTime: series(record.paymentsOverTime ?? record.paymentsReceivedOverTime, "value"),
    ordersPerDay: Array.isArray(record.ordersPerDay)
      ? record.ordersPerDay.map((item) => {
          const row = asRecord(item);
          return { date: str(row.date ?? row.label), count: num(row.count ?? row.value) };
        })
      : [],
    revenueByCategory: Array.isArray(record.revenueByCategory)
      ? record.revenueByCategory.map((item) => {
          const row = asRecord(item);
          return { label: str(row.category ?? row.label ?? row.name), value: money(row.value ?? row.amount) };
        })
      : [],
    bestSellingProducts: Array.isArray(record.bestSellingProducts)
      ? record.bestSellingProducts.map((item) => {
          const row = asRecord(item);
          return {
            product: str(row.product ?? row.productName ?? row.name ?? row.label),
            quantity: num(row.quantity ?? row.count),
            value: money(row.value ?? row.amount),
          };
        })
      : [],
    statusDistribution: Array.isArray(record.statusDistribution)
      ? record.statusDistribution.map((item) => {
          const row = asRecord(item);
          return { status: str(row.status ?? row.label), count: num(row.count ?? row.value) };
        })
      : [],
    paymentMethodDistribution: Array.isArray(record.paymentMethodDistribution)
      ? record.paymentMethodDistribution.map((item) => {
          const row = asRecord(item);
          return { label: str(row.method ?? row.paymentMethod ?? row.label), value: money(row.value ?? row.amount), count: num(row.count) };
        })
      : [],
    busiestPickup: Array.isArray(record.busiestPickup ?? record.busiestPickupSlots)
      ? (record.busiestPickup as unknown[] ?? (record.busiestPickupSlots as unknown[])).map((item) => {
          const row = asRecord(item);
          return { label: str(row.label ?? row.slot ?? row.day), count: num(row.count ?? row.value) };
        })
      : [],
    upcomingPickups: Array.isArray(upcoming) ? upcoming.map((item) => normalizeOrder(item)) : [],
    overdueOrders: Array.isArray(overdue) ? overdue.map((item) => normalizeOrder(item)) : [],
    recentOrders: Array.isArray(recent) ? recent.map((item) => normalizeOrder(item)) : [],
    recentPayments: Array.isArray(payments) ? payments.map(normalizePayment) : [],
  };
}

function normalizeProductionLine(data: unknown): ProductionLine {
  const record = asRecord(data);
  return {
    productionItemId: record.productionItemId == null && record.id == null ? null : num(record.productionItemId ?? record.id),
    orderItemId: record.orderItemId == null ? null : num(record.orderItemId),
    orderId: record.orderId == null ? null : num(record.orderId),
    orderNumber: str(record.orderNumber ?? record.reference),
    paperNumber: str(record.paperNumber ?? record.paperOrderNumber),
    customerName: str(record.customerName ?? record.customer),
    pickupTime: str(record.pickupTime ?? record.time),
    quantity: num(record.quantity),
    estimatedWeight: record.estimatedWeight == null || record.estimatedWeight === "" ? null : str(record.estimatedWeight),
    finalWeight: record.finalWeight == null || record.finalWeight === "" ? null : str(record.finalWeight),
    notes: str(record.notes),
    preparedQuantity: num(record.preparedQuantity),
    preparedWeight: record.preparedWeight == null || record.preparedWeight === "" ? null : str(record.preparedWeight),
    status: str(record.status, "PENDING"),
  };
}

export function normalizeProductionAggregate(data: unknown): ProductionAggregate {
  const record = asRecord(data);
  const lines = Array.isArray(record.lines ?? record.orders) ? (record.lines as unknown[] ?? record.orders as unknown[]).map(normalizeProductionLine) : [];
  return {
    productId: num(record.productId ?? record.id),
    productName: str(record.productName ?? record.name),
    categoryName: str(record.categoryName ?? record.category),
    pricingType: normalizePricingType(record.pricingType),
    totalQuantity: num(record.totalQuantity ?? record.quantity),
    unitPricedQuantity: record.unitPricedQuantity == null ? null : num(record.unitPricedQuantity),
    weightPricedQuantity: record.weightPricedQuantity == null ? null : num(record.weightPricedQuantity),
    totalEstimatedWeight: record.totalEstimatedWeight == null || record.totalEstimatedWeight === "" ? null : str(record.totalEstimatedWeight),
    totalConfirmedWeight: record.totalConfirmedWeight == null || record.totalConfirmedWeight === "" ? null : str(record.totalConfirmedWeight),
    orderCount: num(record.orderCount ?? lines.length),
    preparedQuantity: num(record.preparedQuantity),
    remainingQuantity: num(record.remainingQuantity, Math.max(num(record.totalQuantity ?? record.quantity) - num(record.preparedQuantity), 0)),
    preparedWeight: record.preparedWeight == null || record.preparedWeight === "" ? null : str(record.preparedWeight),
    remainingWeight: record.remainingWeight == null || record.remainingWeight === "" ? null : str(record.remainingWeight),
    pickupTimes: Array.isArray(record.pickupTimes) ? record.pickupTimes.map((item) => str(item)) : [],
    lines,
  };
}

export function normalizeProductionDay(data: unknown, date: string): ProductionDay {
  if (Array.isArray(data)) return { date, items: data.map(normalizeProductionAggregate) };
  const record = asRecord(data);
  const items = record.items ?? record.products ?? record.aggregates ?? record.content ?? [];
  return {
    date: str(record.date, date),
    items: Array.isArray(items) ? items.map(normalizeProductionAggregate) : [],
  };
}

export function normalizeReport(data: unknown, fallbackTitle: string): ReportResult {
  const record = asRecord(data);
  const rawColumns = Array.isArray(record.columns) ? record.columns : [];
  const rawRows = Array.isArray(record.rows) ? record.rows : Array.isArray(record.items) ? record.items : Array.isArray(record.content) ? record.content : Array.isArray(data) ? data : [];
  const columns = rawColumns.length
    ? rawColumns.map((column) => {
        const row = asRecord(column);
        return { key: str(row.key ?? row.field ?? row.name), label: str(row.label ?? row.header ?? row.name) };
      })
    : Object.keys(asRecord(rawRows[0])).map((key) => ({ key, label: key }));
  const rows = rawRows.map((item) => {
    const row = asRecord(item);
    const mapped: Record<string, string | number | null> = {};
    for (const column of columns) {
      const value = row[column.key];
      if (value == null) mapped[column.key] = null;
      else if (typeof value === "number" || typeof value === "string") mapped[column.key] = value;
      else mapped[column.key] = str(value);
    }
    return mapped;
  });
  const summarySource = Array.isArray(record.summary) ? record.summary : [];
  return {
    title: str(record.title, fallbackTitle),
    columns,
    rows,
    summary: summarySource.map((item) => {
      const row = asRecord(item);
      return { label: str(row.label), value: str(row.value) };
    }),
  };
}

export function normalizeAudit(data: unknown): AuditLog {
  const record = asRecord(data);
  const user = isRecord(record.user) ? str(record.user.name ?? record.user.username) : str(record.userName ?? record.username);
  const changes = record.details != null
    ? str(record.details)
    : record.changes == null
      ? ""
      : typeof record.changes === "string"
        ? record.changes
        : JSON.stringify(record.changes);
  return {
    id: num(record.id),
    userName: user || "-",
    action: str(record.action),
    entityType: str(record.entityType),
    entityId: str(record.entityId),
    createdAt: str(record.createdAt),
    changes,
  };
}
