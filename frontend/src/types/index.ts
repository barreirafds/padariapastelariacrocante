export const OrderStatus = {
  PENDING: "PENDING",
  IN_PREPARATION: "IN_PREPARATION",
  READY: "READY",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  UNPAID: "UNPAID",
  PARTIALLY_PAID: "PARTIALLY_PAID",
  PAID: "PAID",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CASH: "CASH",
  MULTIBANCO: "MULTIBANCO",
  MB_WAY: "MB_WAY",
  BANK_TRANSFER: "BANK_TRANSFER",
  OTHER: "OTHER",
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PricingType = {
  WEIGHT: "WEIGHT",
  UNIT: "UNIT",
  HYBRID: "HYBRID",
} as const;
export type PricingType = (typeof PricingType)[keyof typeof PricingType];

export const Role = {
  ADMIN: "ADMIN",
  EMPLOYEE: "EMPLOYEE",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const TransactionType = {
  PAYMENT: "PAYMENT",
  REFUND: "REFUND",
} as const;
export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType];

export const PrintFormat = {
  MM58: "MM58",
  MM80: "MM80",
  A4: "A4",
} as const;
export type PrintFormat = (typeof PrintFormat)[keyof typeof PrintFormat];

export const ReceiptCopy = {
  CUSTOMER: "CUSTOMER",
  INTERNAL: "INTERNAL",
  PRODUCTION: "PRODUCTION",
} as const;
export type ReceiptCopy = (typeof ReceiptCopy)[keyof typeof ReceiptCopy];

export const MarketingChannel = {
  SMS: "SMS",
  EMAIL: "EMAIL",
  WHATSAPP: "WHATSAPP",
  PHONE: "PHONE",
} as const;
export type MarketingChannel = (typeof MarketingChannel)[keyof typeof MarketingChannel];

export const OrderListFilter = {
  ALL: "ALL",
  TODAY: "TODAY",
  TOMORROW: "TOMORROW",
  UPCOMING: "UPCOMING",
  PENDING: "PENDING",
  IN_PREPARATION: "IN_PREPARATION",
  READY: "READY",
  OVERDUE: "OVERDUE",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
} as const;
export type OrderListFilter = (typeof OrderListFilter)[keyof typeof OrderListFilter];

export const ReportType = {
  DAILY_ORDERS: "DAILY_ORDERS",
  MONTHLY_SALES: "MONTHLY_SALES",
  ANNUAL_SALES: "ANNUAL_SALES",
  PAYMENTS: "PAYMENTS",
  OUTSTANDING: "OUTSTANDING",
  PRODUCT_SALES: "PRODUCT_SALES",
  CUSTOMERS: "CUSTOMERS",
  PRODUCTION: "PRODUCTION",
  CANCELLED: "CANCELLED",
} as const;
export type ReportType = (typeof ReportType)[keyof typeof ReportType];

export const ProductionPeriod = {
  ALL: "ALL",
  MORNING: "MORNING",
  AFTERNOON: "AFTERNOON",
} as const;
export type ProductionPeriod = (typeof ProductionPeriod)[keyof typeof ProductionPeriod];

export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserWrite {
  name: string;
  username: string;
  email: string;
  password?: string;
  role: Role;
  active: boolean;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface Category {
  id: number;
  name: string;
  active: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  categoryId: number | null;
  categoryName: string;
  pricingType: PricingType;
  pricePerKg: string | null;
  pricePerUnit: string | null;
  hybridThreshold: number | null;
  active: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductWrite {
  name: string;
  description: string;
  category: string;
  categoryId: number | null;
  pricingType: PricingType;
  pricePerKg: string | null;
  pricePerUnit: string | null;
  hybridThreshold: number | null;
  active: boolean;
}

export interface PriceHistoryEntry {
  id: number;
  productId: number;
  previousPricePerKg: string | null;
  newPricePerKg: string | null;
  previousPricePerUnit: string | null;
  newPricePerUnit: string | null;
  changedBy: string;
  changedAt: string;
}

export interface MarketingConsent {
  channel: MarketingChannel;
  consentGranted: boolean;
  consentDate: string | null;
  revokedAt: string | null;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  nif: string;
  address: string;
  active: boolean;
  birthday: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  lastOrderAt: string | null;
  orderCount: number;
  totalOrderValue: string;
  totalPaid: string;
  marketingConsent: boolean;
  marketingConsentDate: string | null;
  marketingChannels: MarketingChannel[];
  consents: MarketingConsent[];
}

export interface CustomerWrite {
  name: string;
  phone: string;
  email?: string | null;
  nif?: string | null;
  address?: string | null;
  birthday?: string | null;
  notes?: string | null;
  active?: boolean;
  marketingChannels?: MarketingChannel[];
}

export interface FavouriteProduct {
  productId: number;
  productName: string;
  timesOrdered: number;
  totalQuantity: number;
}

export interface Payment {
  id: number;
  orderId: number;
  amount: string;
  transactionType: TransactionType;
  paymentMethod: PaymentMethod;
  notes: string;
  registeredByName: string;
  createdAt: string;
}

export interface PaymentWrite {
  amount: string;
  paymentMethod: PaymentMethod;
  transactionType: TransactionType;
  notes?: string | null;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  categoryName: string;
  pricingType: PricingType;
  quantity: number;
  estimatedWeight: string | null;
  finalWeight: string | null;
  pricePerUnit: string | null;
  pricePerKg: string | null;
  hybridThreshold: number | null;
  estimatedSubtotal: string;
  finalSubtotal: string | null;
  subtotal: string;
  notes: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  paperNumber: string;
  customerId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupDateTime: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  overdue: boolean;
  estimatedTotal: string;
  finalTotal: string | null;
  total: string;
  totalIsEstimated: boolean;
  requiredDeposit: string;
  amountPaid: string;
  outstanding: string;
  refundDue: string;
  depositWarning: boolean;
  notes: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string;
  version: number;
  items: OrderItem[];
  payments: Payment[];
}

export interface OrderItemWrite {
  id?: number;
  productId: number;
  quantity: number;
  estimatedWeight?: string | null;
  finalWeight?: string | null;
  notes?: string | null;
  individualWeights?: string[] | null;
}

export interface OrderWrite {
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  pickupDateTime: string;
  notes?: string | null;
  version?: number;
  items: OrderItemWrite[];
}

export interface OrderQuery {
  q?: string;
  filter?: OrderListFilter;
  from?: string;
  to?: string;
  paymentStatus?: PaymentStatus | "";
  productId?: number | "";
  customerId?: number;
  pickupTimeFrom?: string;
  pickupTimeTo?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface CustomerProfile extends Customer {
  orders: Order[];
  payments: Payment[];
  favourites: FavouriteProduct[];
  averageOrderValue: string;
}

export interface AppSettings {
  businessName: string;
  taxNumber: string;
  telephone: string;
  mobile: string;
  email: string;
  address: string;
  logoUrl: string | null;
  slogan: string;
  depositThreshold: string;
  depositPercentage: string;
  overdueMinutes: number;
  receiptFooter: string;
  timezone: string;
  orderNumberPrefix: string;
  defaultOrderStatus: OrderStatus;
  printFormat: PrintFormat;
  showLogoOnReceipt: boolean;
  enableCustomerCopy: boolean;
  enableInternalCopy: boolean;
  enableProductionCopy: boolean;
  language: string;
  theme: string;
  seasonalPeriodEnabled: boolean;
  seasonalPeriodStart: string | null;
  seasonalPeriodEnd: string | null;
}

export interface DashboardKpis {
  orderValue: string;
  amountReceived: string;
  amountOutstanding: string;
  orderCount: number;
  pendingCount: number;
  overdueCount: number;
  deliveredCount: number;
  cancelledCount: number;
  depositsReceived: string;
  averageOrderValue: string;
  customerCount: number;
  newCustomers: number;
}

export interface NamedAmount {
  label: string;
  value: string;
  count?: number;
}

export interface DashboardData {
  kpis: DashboardKpis;
  orderValueOverTime: { date: string; value: string }[];
  paymentsOverTime: { date: string; value: string }[];
  ordersPerDay: { date: string; count: number }[];
  revenueByCategory: NamedAmount[];
  bestSellingProducts: { product: string; quantity: number; value: string }[];
  statusDistribution: { status: string; count: number }[];
  paymentMethodDistribution: NamedAmount[];
  busiestPickup: { label: string; count: number }[];
  upcomingPickups: Order[];
  overdueOrders: Order[];
  recentOrders: Order[];
  recentPayments: Payment[];
}

export interface ProductionLine {
  productionItemId: number | null;
  orderItemId: number | null;
  orderId: number | null;
  orderNumber: string;
  paperNumber: string;
  customerName: string;
  pickupTime: string;
  quantity: number;
  estimatedWeight: string | null;
  finalWeight: string | null;
  notes: string;
  preparedQuantity: number;
  preparedWeight: string | null;
  status: string;
}

export interface ProductionAggregate {
  productId: number;
  productName: string;
  categoryName: string;
  pricingType: PricingType;
  totalQuantity: number;
  unitPricedQuantity: number | null;
  weightPricedQuantity: number | null;
  totalEstimatedWeight: string | null;
  totalConfirmedWeight: string | null;
  orderCount: number;
  preparedQuantity: number;
  remainingQuantity: number;
  preparedWeight: string | null;
  remainingWeight: string | null;
  pickupTimes: string[];
  lines: ProductionLine[];
}

export interface ProductionDay {
  date: string;
  items: ProductionAggregate[];
}

export interface ReportColumn {
  key: string;
  label: string;
}

export interface ReportResult {
  title: string;
  columns: ReportColumn[];
  rows: Record<string, string | number | null>[];
  summary: { label: string; value: string }[];
}

export interface AuditLog {
  id: number;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  changes: string;
}
