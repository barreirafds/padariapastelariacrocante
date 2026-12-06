import type { PricingType, ProductionDay, ProductionLine, ProductionPeriod } from "@/types";
import { api } from "@/services/api";
import { toCsv } from "@/utils/csv";

interface ProductionQuery {
  date: string;
  category?: string;
  categoryId?: number | "";
  timeFrom?: string;
  timeTo?: string;
  period?: ProductionPeriod;
}

export async function getProduction(params: ProductionQuery): Promise<ProductionDay> {
  const { data } = await api.get("/production", { params: { date: params.date } });
  return mapProduction(data, params.date, params.category);
}

export async function exportProduction(params: ProductionQuery): Promise<Blob> {
  const day = await getProduction(params);
  const csv = toCsv(day.items.map((item) => ({
    Produto: item.productName,
    Categoria: item.categoryName,
    Quantidade: item.totalQuantity,
    "Peso (kg)": item.totalEstimatedWeight ?? "",
    Encomendas: item.orderCount,
    Preparadas: item.preparedQuantity,
    "Por preparar": item.remainingQuantity,
  })));
  return new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
}

function mapProduction(data: unknown, fallbackDate: string, category?: string): ProductionDay {
  const record = data && typeof data === "object" ? data as Record<string, unknown> : {};
  const orders = Array.isArray(record.orders) ? record.orders : [];
  const aggregates = Array.isArray(record.items) ? record.items : [];
  const items = aggregates.map((entry) => {
    const item = entry as Record<string, unknown>;
    const productId = Number(item.productId ?? 0);
    const lines: ProductionLine[] = orders.flatMap((orderEntry) => {
      const order = orderEntry as Record<string, unknown>;
      const orderItems = Array.isArray(order.items) ? order.items : [];
      return orderItems
        .filter((line) => Number((line as Record<string, unknown>).productId) === productId)
        .map((lineEntry) => {
          const line = lineEntry as Record<string, unknown>;
          const pickup = String(order.pickupAt ?? "");
          const status = String(order.status ?? "PENDING");
          const ready = status === "READY" || status === "DELIVERED";
          return {
            productionItemId: order.id == null ? null : Number(order.id),
            orderItemId: line.id == null ? null : Number(line.id),
            orderId: order.id == null ? null : Number(order.id),
            orderNumber: String(order.orderNumber ?? ""),
            pickupTime: pickup.length >= 16 ? pickup.slice(11, 16) : "",
            quantity: Number(line.quantity ?? 0),
            estimatedWeight: line.weightKg == null || line.weightKg === "" ? null : String(line.weightKg),
            finalWeight: null,
            notes: String(line.notes ?? ""),
            preparedQuantity: ready ? Number(line.quantity ?? 1) : 0,
            preparedWeight: ready && line.weightKg != null ? String(line.weightKg) : null,
            status,
          };
        });
    });
    const prepared = lines.filter((line) => line.status === "READY" || line.status === "DELIVERED").length;
    return {
      productId,
      productName: String(item.productName ?? ""),
      categoryName: String(item.category ?? ""),
      pricingType: String(item.pricingType ?? "UNIT") as PricingType,
      totalQuantity: Number(item.totalQuantity ?? 0),
      unitPricedQuantity: null,
      weightPricedQuantity: null,
      totalEstimatedWeight: item.totalWeightKg == null || item.totalWeightKg === "" ? null : String(item.totalWeightKg),
      totalConfirmedWeight: null,
      orderCount: Number(item.orderCount ?? lines.length),
      preparedQuantity: prepared,
      remainingQuantity: Math.max(lines.length - prepared, 0),
      preparedWeight: null,
      remainingWeight: null,
      pickupTimes: [...new Set(lines.map((line) => line.pickupTime).filter(Boolean))],
      lines,
    };
  }).filter((item) => !category || item.categoryName === category);
  return { date: String(record.date ?? fallbackDate), items };
}
