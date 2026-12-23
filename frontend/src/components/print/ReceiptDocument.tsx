import type { AppSettings, Order, PrintFormat, ReceiptCopy } from "@/types";
import { formatDate, formatDateTime, formatTime } from "@/utils/dates";
import { formatCurrency, formatAmount, formatWeight } from "@/utils/money";
import { PAYMENT_STATUS_LABEL } from "@/utils/labels";
import { formatPhone } from "@/utils/phone";

function formatClass(format: PrintFormat) {
  if (format === "MM58") return "receipt receipt-58";
  if (format === "A4") return "receipt receipt-a4";
  return "receipt receipt-80";
}

function copyTitle(copy: ReceiptCopy) {
  if (copy === "INTERNAL") return "CÓPIA INTERNA";
  if (copy === "PRODUCTION") return "CÓPIA DE PRODUÇÃO";
  return "COMPROVATIVO DE ENCOMENDA";
}

export function ReceiptDocument({
  order,
  settings,
  copy,
  format,
}: {
  order: Order;
  settings: AppSettings;
  copy: ReceiptCopy;
  format: PrintFormat;
}) {
  const production = copy === "PRODUCTION";
  const receiptFormat = copy === "CUSTOMER" ? "MM80" : format;
  const logo = settings.showLogoOnReceipt ? (settings.logoUrl || "/logo-mark.png") : null;
  return (
    <article className={`${formatClass(receiptFormat)} receipt-page`}>
      {logo && <img src={logo} alt="" className="receipt-logo" />}
      <p className="text-center font-bold">{settings.businessName || "Pastelaria Crocante"}</p>
      {settings.slogan && <p className="text-center">{settings.slogan}</p>}
      {!production && (
        <>
          {settings.taxNumber && <p className="text-center">NIF: {settings.taxNumber}</p>}
          {settings.telephone && <p className="text-center">Tel: {settings.telephone}</p>}
          {settings.mobile && <p className="text-center">Tlm: {settings.mobile}</p>}
          {settings.address && <p className="text-center">{settings.address}</p>}
        </>
      )}
      <hr className="receipt-rule" />
      <p className="text-center font-bold">{copyTitle(copy)}</p>
      {order.paperNumber && <p>Nº papel: {order.paperNumber}</p>}
      <p>Encomenda: {order.orderNumber || `#${order.id}`}</p>
      {!production && <p>Registo: {formatDateTime(order.createdAt)}</p>}
      {!production && (
        <>
          <p>Cliente: {order.customerName}</p>
          <p>Telefone: {formatPhone(order.customerPhone)}</p>
        </>
      )}
      <p className="receipt-pickup">RECOLHA: {formatDate(order.pickupDateTime)} - {formatTime(order.pickupDateTime)}</p>
      <hr className="receipt-rule" />
      {order.items.map((item) => (
        <div key={item.id} className="mb-2">
          <p className="font-bold">{item.productName}</p>
          {item.pricingType === "UNIT" && (
            <p>{item.quantity} un.{!production && item.pricePerUnit ? ` x ${formatCurrency(item.pricePerUnit)}` : ""}</p>
          )}
          {item.pricingType !== "UNIT" && (
            <p>
              {item.quantity} un.
              {(item.finalWeight || item.estimatedWeight) ? ` | ${formatWeight(item.finalWeight || item.estimatedWeight)} kg` : ""}
              {!production && item.pricePerKg && item.pricingType === "WEIGHT" ? ` · ${formatAmount(item.pricePerKg)} €/kg` : ""}
              {!production && item.pricingType === "HYBRID" && item.pricePerUnit && !item.estimatedWeight ? ` x ${formatCurrency(item.pricePerUnit)}` : ""}
              {!production && item.pricingType === "HYBRID" && item.pricePerKg && item.estimatedWeight ? ` · ${formatAmount(item.pricePerKg)} €/kg` : ""}
            </p>
          )}
          {!production && <p>Subtotal: {formatCurrency(item.subtotal)}</p>}
          {item.notes && <p>Nota: {item.notes}</p>}
        </div>
      ))}
      <hr className="receipt-rule" />
      {!production && (
        <>
          <p className="font-bold">TOTAL: {formatCurrency(order.total)}{order.totalIsEstimated ? " (estimado)" : ""}</p>
          <p>CAUÇÃO OBRIGATÓRIA: {formatCurrency(order.requiredDeposit)}</p>
          <p>VALOR PAGO: {formatCurrency(order.amountPaid)}</p>
          <p>VALOR EM FALTA: {formatCurrency(order.outstanding)}</p>
          {Number(order.refundDue) > 0 && <p>A REEMBOLSAR: {formatCurrency(order.refundDue)}</p>}
          <p>Pagamento: {PAYMENT_STATUS_LABEL[order.paymentStatus]}</p>
        </>
      )}
      {(order.notes || !production) && order.notes && (
        <>
          <p className="mt-2 font-bold">Observações:</p>
          <p>{order.notes}</p>
        </>
      )}
      {production && order.notes && <p>Notas: {order.notes}</p>}
      {!production && <p className="mt-2">Funcionário: {order.createdByName}</p>}
      <hr className="receipt-rule" />
      {!production && settings.receiptFooter && <p className="text-center">{settings.receiptFooter}</p>}
      <p className="mt-2 text-center font-semibold">Este documento não serve de fatura.</p>
    </article>
  );
}
