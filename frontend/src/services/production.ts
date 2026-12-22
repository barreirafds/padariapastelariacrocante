import type { PricingType, ProductionDay, ProductionLine, ProductionPeriod } from "@/types";
import { api } from "@/services/api";
import { downloadText, toCsv } from "@/utils/csv";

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

export async function prepareProductionItem(orderItemId: number, payload: {
  preparedQuantity: number;
  preparedWeight?: number | null;
  status?: "PENDING" | "READY";
  notes?: string | null;
}): Promise<void> {
  await api.post(`/production/items/${orderItemId}/prepare`, {
    preparedQuantity: payload.preparedQuantity,
    preparedWeight: payload.preparedWeight ?? null,
    status: payload.status ?? "READY",
    notes: payload.notes ?? null,
  });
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

/** Extrai o n.º da nota de papel gravado nas notas da encomenda. */
export function paperNumberFromNotes(notes: string | null | undefined): string {
  const match = /Nota papel N\.?[ºo°.]?\s*(\d+)/i.exec(notes ?? "");
  return match?.[1] ?? "";
}

/** CSV detalhado: uma linha por encomenda que contém o produto. */
export function exportProductionProductDetail(
  productName: string,
  lines: { orderNumber: string; paperNumber?: string; customerName: string; quantity: number; estimatedWeight: string | null; pickupTime: string; notes: string }[],
  date: string,
): void {
  const rows = lines.map((line) => ({
    "Nº papel": line.paperNumber || "",
    "Nº encomenda": line.orderNumber,
    Cliente: line.customerName,
    Quantidade: line.quantity,
    "Peso (kg)": line.estimatedWeight ?? "",
    Hora: line.pickupTime,
    Notas: line.notes,
  }));
  const safeName = productName.replace(/[^\wÀ-ÿ\- ]+/g, "").trim().replace(/\s+/g, "-") || "produto";
  downloadText(toCsv(rows), `producao-${safeName}-${date}.csv`);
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
          const productionStatus = String(line.productionStatus ?? "PENDING").toUpperCase();
          const preparedQuantity = Number(line.preparedQuantity ?? 0);
          const quantity = Number(line.quantity ?? 0);
          const ready = productionStatus === "READY";
          return {
            productionItemId: line.productionItemId == null ? null : Number(line.productionItemId),
            orderItemId: line.id == null ? null : Number(line.id),
            orderId: order.id == null ? null : Number(order.id),
            orderNumber: String(order.orderNumber ?? ""),
            paperNumber: paperNumberFromNotes(typeof order.notes === "string" ? order.notes : ""),
            customerName: String(order.customerName ?? ""),
            pickupTime: pickup.length >= 16 ? pickup.slice(11, 16) : "",
            quantity,
            estimatedWeight: line.weightKg == null || line.weightKg === "" ? null : String(line.weightKg),
            finalWeight: line.finalWeightKg == null || line.finalWeightKg === "" ? null : String(line.finalWeightKg),
            notes: String(line.notes ?? ""),
            preparedQuantity: ready ? (preparedQuantity || quantity || 1) : preparedQuantity,
            preparedWeight: line.preparedWeight == null || line.preparedWeight === "" ? null : String(line.preparedWeight),
            status: productionStatus,
          };
        });
    });
    const preparedFromLines = lines.filter((line) => line.status === "READY").length;
    const preparedQuantity = item.preparedQuantity == null
      ? preparedFromLines
      : Number(item.preparedQuantity);
    const remainingFromApi = item.remainingQuantity == null ? null : Number(item.remainingQuantity);
    return {
      productId,
      productName: String(item.productName ?? ""),
      categoryName: String(item.category ?? ""),
      pricingType: String(item.pricingType ?? "UNIT") as PricingType,
      totalQuantity: Number(item.totalQuantity ?? 0),
      unitPricedQuantity: null,
      weightPricedQuantity: null,
      totalEstimatedWeight: item.totalWeightKg == null || item.totalWeightKg === "" ? null : String(item.totalWeightKg),
      totalConfirmedWeight: item.preparedWeightKg == null || item.preparedWeightKg === "" ? null : String(item.preparedWeightKg),
      orderCount: Number(item.orderCount ?? lines.length),
      preparedQuantity,
      remainingQuantity: remainingFromApi ?? Math.max(lines.length - preparedFromLines, 0),
      preparedWeight: item.preparedWeightKg == null || item.preparedWeightKg === "" ? null : String(item.preparedWeightKg),
      remainingWeight: item.remainingWeightKg == null || item.remainingWeightKg === "" ? null : String(item.remainingWeightKg),
      pickupTimes: [...new Set(lines.map((line) => line.pickupTime).filter(Boolean))],
      lines,
    };
  }).filter((item) => !category || item.categoryName === category);
  return { date: String(record.date ?? fallbackDate), items };
}
