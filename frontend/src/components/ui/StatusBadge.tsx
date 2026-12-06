import type { OrderStatus, PaymentStatus } from "@/types";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/utils/labels";
import { cn } from "@/utils/cn";

const orderClass: Record<OrderStatus, string> = {
  PENDING: "bg-status-grey-50 text-status-grey",
  IN_PREPARATION: "bg-status-blue-50 text-status-blue",
  READY: "bg-status-green-50 text-status-green",
  DELIVERED: "bg-status-green-50 text-status-green",
  CANCELLED: "bg-status-grey-50 text-status-grey",
};

export function StatusBadge({ status, overdue = false }: { status: OrderStatus; overdue?: boolean }) {
  if (overdue && status !== "DELIVERED" && status !== "CANCELLED") {
    return (
      <span className="inline-flex flex-nowrap items-center gap-1 whitespace-nowrap">
        <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-bold", orderClass[status])}>{ORDER_STATUS_LABEL[status]}</span>
        <span className="inline-flex rounded-full bg-status-red-50 px-2.5 py-1 text-xs font-bold text-status-red">Em Atraso</span>
      </span>
    );
  }
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-bold", orderClass[status])}>{ORDER_STATUS_LABEL[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const className = status === "PAID"
    ? "bg-status-green-50 text-status-green"
    : status === "PARTIALLY_PAID"
      ? "bg-gold-50 text-gold-700"
      : "bg-status-grey-50 text-status-grey";
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-bold", className)}>{PAYMENT_STATUS_LABEL[status]}</span>;
}
