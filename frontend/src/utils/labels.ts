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

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  LOGIN: "Início de sessão",
  LOGIN_FAILED: "Falha de início de sessão",
  LOGOUT: "Terminar sessão",
  PASSWORD_CHANGED: "Palavra-passe alterada",
  PASSWORD_RESET: "Palavra-passe redefinida",
  USER_CREATED: "Utilizador criado",
  USER_UPDATED: "Utilizador atualizado",
  USER_ACTIVATED: "Utilizador ativado",
  USER_DEACTIVATED: "Utilizador desativado",
  PRODUCT_CREATED: "Produto criado",
  PRODUCT_UPDATED: "Produto atualizado",
  PRODUCT_DEACTIVATED: "Produto desativado",
  CUSTOMER_CREATED: "Cliente criado",
  CUSTOMER_UPDATED: "Cliente atualizado",
  CUSTOMER_DEACTIVATED: "Cliente desativado",
  CUSTOMER_EXPORTED: "Clientes exportados",
  CUSTOMER_ANONYMIZED: "Cliente anonimizado",
  MARKETING_CONSENT_RECORDED: "Consentimento de marketing registado",
  MARKETING_CONSENT_REVOKED: "Consentimento de marketing revogado",
  ORDER_CREATED: "Encomenda criada",
  ORDER_UPDATED: "Encomenda atualizada",
  ORDER_STATUS_CHANGED: "Estado da encomenda alterado",
  PAYMENT_RECORDED: "Pagamento registado",
  REFUND_RECORDED: "Reembolso registado",
  SETTINGS_UPDATED: "Definições atualizadas",
  PRODUCTION_PREPARED: "Produção marcada como preparada",
};

export const ENTITY_TYPE_LABEL: Record<string, string> = {
  Order: "Encomenda",
  Product: "Produto",
  Customer: "Cliente",
  User: "Utilizador",
  Payment: "Pagamento",
  Settings: "Definições",
  BusinessSettings: "Definições",
  ProductionItem: "Produção",
  MarketingConsent: "Consentimento",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABEL[action] ?? action.replaceAll("_", " ").toLowerCase();
}

export function entityTypeLabel(entityType: string): string {
  return ENTITY_TYPE_LABEL[entityType] ?? entityType;
}

export function formatProductPrice(product: {
  pricingType: PricingType;
  pricePerKg: string | null;
  pricePerUnit: string | null;
}): string {
  if (product.pricingType === "HYBRID") return "Preço variável";
  if (product.pricingType === "WEIGHT") return `${formatAmount(product.pricePerKg)} €/kg`;
  return `${formatAmount(product.pricePerUnit)} €/un.`;
}
