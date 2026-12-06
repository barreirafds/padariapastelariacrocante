import type { OrderStatus, PaymentMethod, PaymentStatus, PricingType, Role } from "@/types";
import { formatAmount } from "@/utils/money";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  EMPLOYEE: "Funcionário",
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pendente",
  IN_PREPARATION: "Em Preparação",
  READY: "Pronta",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelada",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: "Não Pago",
  PARTIALLY_PAID: "Parcialmente Pago",
  PAID: "Pago",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: "Numerário",
  MULTIBANCO: "Multibanco",
  MB_WAY: "MB WAY",
  BANK_TRANSFER: "Transferência Bancária",
  OTHER: "Outro",
};

export const PRICING_TYPE_LABEL: Record<PricingType, string> = {
  WEIGHT: "Peso",
  UNIT: "Unidade",
  HYBRID: "Híbrido",
};

export function formatProductPrice(product: {
  pricingType: PricingType;
  pricePerKg: string | null;
  pricePerUnit: string | null;
}): string {
  if (product.pricingType === "HYBRID") return "Preço variável";
  if (product.pricingType === "WEIGHT") return `${formatAmount(product.pricePerKg)} €/kg`;
  return `${formatAmount(product.pricePerUnit)} €/un.`;
}
