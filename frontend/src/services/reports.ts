import type { ReportResult, ReportType } from "@/types";
import { api } from "@/services/api";
import { listCustomers } from "@/services/customers";
import { formatCurrency, formatWeight } from "@/utils/money";
import { PRICING_TYPE_LABEL, PAYMENT_METHOD_LABEL } from "@/utils/labels";
import type { PaymentMethod, PricingType } from "@/types";

const TITLES: Record<ReportType, string> = {
  DAILY_ORDERS: "Encomendas diárias",
  MONTHLY_SALES: "Vendas mensais",
  ANNUAL_SALES: "Vendas anuais",
  PAYMENTS: "Pagamentos recebidos",
  OUTSTANDING: "Valores em falta",
  PRODUCT_SALES: "Vendas por produto",
  CUSTOMERS: "Clientes",
  PRODUCTION: "Produção",
  CANCELLED: "Encomendas canceladas",
};

export function reportTitle(type: ReportType): string {
  return TITLES[type];
}

export async function getReport(type: ReportType, from: string, to: string): Promise<ReportResult> {
  if (type === "PAYMENTS") return paymentsReport(from, to);
  if (type === "PRODUCT_SALES" || type === "PRODUCTION") return productsReport(type, from, to);
  if (type === "CUSTOMERS") return customersReport();
  return salesReport(type, from, to);
}

export async function exportReport(type: ReportType, _from: string, _to: string, format: "csv" | "pdf"): Promise<Blob> {
  if (format === "csv" && type === "CUSTOMERS") {
    const response = await api.get<Blob>("/customers/export", { responseType: "blob" });
    return response.data;
  }
  throw new Error("A exportação é gerada a partir do relatório apresentado.");
}

async function salesReport(type: ReportType, from: string, to: string): Promise<ReportResult> {
  const { data } = await api.get("/reports/sales", { params: { from, to } });
  const record = data as {
    orderCount: number;
    cancelledCount: number;
    revenue: string;
    collected: string;
    outstanding: string;
    byDay: { date: string; orderCount: number; revenue: string; collected: string }[];
  };
  return {
    title: TITLES[type],
    columns: [
      { key: "date", label: "Data" },
      { key: "orderCount", label: "Encomendas" },
      { key: "revenue", label: "Receita" },
      { key: "collected", label: "Recebido" },
    ],
    rows: (record.byDay ?? [])
      .filter((day) => Number(day.orderCount) > 0)
      .map((day) => ({
        date: day.date,
        orderCount: day.orderCount,
        revenue: formatCurrency(day.revenue),
        collected: formatCurrency(day.collected),
      })),
    summary: [
      { label: "Encomendas", value: String(record.orderCount ?? 0) },
      { label: "Canceladas", value: String(record.cancelledCount ?? 0) },
      { label: "Receita", value: formatCurrency(record.revenue) },
      { label: "Recebido", value: formatCurrency(record.collected) },
      { label: "Por receber", value: formatCurrency(record.outstanding) },
    ],
  };
}

async function productsReport(type: ReportType, from: string, to: string): Promise<ReportResult> {
  const { data } = await api.get("/reports/products", { params: { from, to } });
  const lines = (data as { lines?: Record<string, unknown>[] }).lines ?? [];
  return {
    title: TITLES[type],
    columns: [
      { key: "product", label: "Produto" },
      { key: "category", label: "Categoria" },
      { key: "pricing", label: "Preço" },
      { key: "quantity", label: "Quantidade" },
      { key: "weight", label: "Peso (kg)" },
      { key: "revenue", label: "Receita" },
      { key: "lines", label: "Linhas" },
    ],
    rows: lines.map((line) => ({
      product: String(line.productName ?? ""),
      category: String(line.category ?? ""),
      pricing: PRICING_TYPE_LABEL[String(line.pricingType) as PricingType] ?? String(line.pricingType ?? ""),
      quantity: line.quantity == null ? "" : String(line.quantity),
      weight: line.weightKg == null ? "" : formatWeight(line.weightKg as string | number),
      revenue: formatCurrency(line.revenue as string),
      lines: Number(line.lineCount ?? 0),
    })),
    summary: [{ label: "Produtos", value: String(lines.length) }],
  };
}

async function paymentsReport(from: string, to: string): Promise<ReportResult> {
  const { data } = await api.get("/reports/payments", { params: { from, to } });
  const record = data as {
    totalPayments: string;
    totalRefunds: string;
    net: string;
    byMethod: { method: PaymentMethod; payments: string; refunds: string; net: string }[];
  };
  return {
    title: TITLES.PAYMENTS,
    columns: [
      { key: "method", label: "Método" },
      { key: "payments", label: "Pagamentos" },
      { key: "refunds", label: "Reembolsos" },
      { key: "net", label: "Líquido" },
    ],
    rows: (record.byMethod ?? []).map((row) => ({
      method: PAYMENT_METHOD_LABEL[row.method] ?? row.method,
      payments: formatCurrency(row.payments),
      refunds: formatCurrency(row.refunds),
      net: formatCurrency(row.net),
    })),
    summary: [
      { label: "Pagamentos", value: formatCurrency(record.totalPayments) },
      { label: "Reembolsos", value: formatCurrency(record.totalRefunds) },
      { label: "Líquido", value: formatCurrency(record.net) },
    ],
  };
}

async function customersReport(): Promise<ReportResult> {
  const collected: ReportResult["rows"] = [];
  let page = 0;
  let total = 1;
  while (collected.length < total && page < 20) {
    const result = await listCustomers({ page, size: 100 });
    total = result.total;
    collected.push(...result.items.map((customer) => ({
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      nif: customer.nif,
      orders: customer.orderCount,
      active: customer.active ? "Ativo" : "Inativo",
    })));
    if (!result.items.length) break;
    page += 1;
  }
  return {
    title: TITLES.CUSTOMERS,
    columns: [
      { key: "name", label: "Nome" },
      { key: "phone", label: "Telefone" },
      { key: "email", label: "E-mail" },
      { key: "nif", label: "NIF" },
      { key: "active", label: "Estado" },
    ],
    rows: collected,
    summary: [{ label: "Clientes", value: String(total) }],
  };
}
