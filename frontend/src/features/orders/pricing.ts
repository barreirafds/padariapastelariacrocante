import type { PricingType } from "@/types";
import {
  fromCents,
  moneyTimesQuantity,
  moneyTimesWeight,
  requiredDepositCents,
  sumCents,
  toCents,
  weightToMilli,
  type MoneyInput,
} from "@/utils/money";

export interface DraftItem {
  key: string;
  serverItemId?: number;
  productId: number;
  productName: string;
  categoryName: string;
  pricingType: PricingType;
  pricePerKg: string | null;
  pricePerUnit: string | null;
  hybridThreshold: number | null;
  quantity: number;
  estimatedWeight: string;
  finalWeight: string;
  notes: string;
  useIndividualWeights: boolean;
  individualWeights: string[];
}

export interface PricedLine {
  key: string;
  mode: "UNIT" | "WEIGHT";
  quantity: number;
  estimatedWeight: string | null;
  finalWeight: string | null;
  priceLabel: string;
  estimatedSubtotal: string;
  finalSubtotal: string | null;
  needsWeight: boolean;
  weightMissing: boolean;
}

export interface PricePreview {
  lines: PricedLine[];
  productCount: number;
  estimatedTotal: string;
  finalTotal: string | null;
  totalIsEstimated: boolean;
  displayTotal: string;
  requiredDeposit: string;
}

function positiveWeight(value: string): boolean {
  return weightToMilli(value) > 0;
}

function combinedWeight(item: DraftItem): string {
  if (!item.useIndividualWeights) return item.estimatedWeight.trim();
  const totalMilli = item.individualWeights.reduce((sum, weight) => sum + weightToMilli(weight), 0);
  const kilos = Math.floor(totalMilli / 1000);
  const fraction = String(totalMilli % 1000).padStart(3, "0");
  return `${kilos}.${fraction}`;
}

export function hybridQuantity(items: DraftItem[], productId: number): number {
  return items
    .filter((item) => item.productId === productId && item.pricingType === "HYBRID")
    .reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? item.quantity : 0), 0);
}

export function lineMode(item: DraftItem, items: DraftItem[]): "UNIT" | "WEIGHT" {
  if (item.pricingType === "UNIT") return "UNIT";
  if (item.pricingType === "WEIGHT") return "WEIGHT";
  const threshold = item.hybridThreshold ?? 5;
  return hybridQuantity(items, item.productId) >= threshold ? "WEIGHT" : "UNIT";
}

function priceLabel(item: DraftItem, mode: "UNIT" | "WEIGHT"): string {
  if (mode === "WEIGHT") return `${item.pricePerKg ?? "0.00"} €/kg`;
  return `${item.pricePerUnit ?? "0.00"} €/un.`;
}

export function previewOrder(
  items: DraftItem[],
  depositThreshold: MoneyInput,
  depositPercentage: MoneyInput,
): PricePreview {
  const lines: PricedLine[] = items.map((item) => {
    const mode = lineMode(item, items);
    const estimatedWeight = mode === "WEIGHT" ? combinedWeight(item) : null;
    const finalWeight = item.finalWeight.trim() || null;
    const needsWeight = mode === "WEIGHT";
    const weightMissing = needsWeight && !positiveWeight(estimatedWeight ?? "");
    const estimatedSubtotal = mode === "UNIT"
      ? moneyTimesQuantity(item.pricePerUnit, item.quantity)
      : weightMissing
        ? "0.00"
        : moneyTimesWeight(item.pricePerKg, estimatedWeight ?? "0");
    const finalSubtotal = mode === "UNIT"
      ? estimatedSubtotal
      : finalWeight && positiveWeight(finalWeight)
        ? moneyTimesWeight(item.pricePerKg, finalWeight)
        : null;
    return {
      key: item.key,
      mode,
      quantity: item.quantity,
      estimatedWeight: estimatedWeight && positiveWeight(estimatedWeight) ? estimatedWeight : estimatedWeight || null,
      finalWeight,
      priceLabel: priceLabel(item, mode),
      estimatedSubtotal,
      finalSubtotal,
      needsWeight,
      weightMissing,
    };
  });

  const estimatedTotal = fromCents(sumCents(lines.map((line) => line.estimatedSubtotal)));
  const weightsComplete = lines.every((line) => line.mode === "UNIT" || (line.finalSubtotal != null && !line.weightMissing));
  const finalTotal = weightsComplete
    ? fromCents(sumCents(lines.map((line) => line.finalSubtotal ?? line.estimatedSubtotal)))
    : null;
  const totalIsEstimated = finalTotal == null;
  const displayTotal = finalTotal ?? estimatedTotal;
  const requiredDeposit = fromCents(requiredDepositCents(toCents(displayTotal), depositThreshold, depositPercentage));

  return {
    lines,
    productCount: items.reduce((sum, item) => sum + item.quantity, 0),
    estimatedTotal,
    finalTotal,
    totalIsEstimated,
    displayTotal,
    requiredDeposit,
  };
}

export function lineByKey(preview: PricePreview, key: string): PricedLine | undefined {
  return preview.lines.find((line) => line.key === key);
}
