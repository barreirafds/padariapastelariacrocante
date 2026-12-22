import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Order, OrderStatus, PaymentMethod } from "@/types";
import { PaymentMethod as PaymentMethodValue } from "@/types";
import { useConfirm } from "@/contexts/ConfirmContext";
import { usePrint } from "@/contexts/PrintContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { cancelOrder, duplicateOrder, refundOrder, registerPayment, updateOrderStatus } from "@/services/orders";
import { getErrorMessage } from "@/utils/errors";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/utils/labels";
import { formatCurrency, toCents } from "@/utils/money";

export function useOrderActions(onChanged: () => void) {
  const toast = useToast();
  const confirm = useConfirm();
  const print = usePrint();
  const navigate = useNavigate();
  const [payTarget, setPayTarget] = useState<Order | null>(null);
  const [refundTarget, setRefundTarget] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [deliverTarget, setDeliverTarget] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(order: Order, status: OrderStatus) {
    const label = ORDER_STATUS_LABEL[status];
    const accepted = await confirm({
      title: "Alterar estado",
      message: `Alterar a encomenda ${order.paperNumber || order.orderNumber || order.id} para «${label}»?`,
      confirmLabel: label,
    });
    if (!accepted) return;
    await run(() => updateOrderStatus(order.id, status, order.version).then(() => undefined), "Estado atualizado.");
  }

  async function duplicate(order: Order) {
    setBusy(true);
    try {
      const created = await duplicateOrder(order.id);
      toast.success("Encomenda duplicada.");
      navigate(`/encomendas/${created.id}/editar`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deliver(order: Order, markPaid: boolean) {
    if (markPaid) {
      setDeliverTarget(order);
      return;
    }
    if (toCents(order.outstanding) > 0) {
      const accepted = await confirm({
        title: "Entregar com valor em falta",
        message: "A encomenda ainda não está paga na totalidade. Pretende entregá-la mesmo assim?",
        confirmLabel: "Entregar",
        danger: true,
      });
      if (!accepted) return;
    }
    await run(() => updateOrderStatus(order.id, "DELIVERED", order.version).then(() => undefined), "Encomenda marcada como entregue.");
  }

  const dialogs: ReactNode = (
    <>
      {payTarget && (
        <PaymentModal
          title="Registar pagamento"
          amountLabel="Valor recebido"
          defaultAmount={payTarget.outstanding}
          busy={busy}
          onClose={() => setPayTarget(null)}
          onSubmit={(payload) => run(async () => {
            await registerPayment(payTarget.id, { amount: payload.amount, method: payload.paymentMethod, notes: payload.notes, version: payTarget.version });
            setPayTarget(null);
          }, "Pagamento registado.")}
        />
      )}
      {refundTarget && (
        <PaymentModal
          title="Registar reembolso"
          amountLabel="Valor a reembolsar"
          defaultAmount={refundTarget.refundDue}
          busy={busy}
          onClose={() => setRefundTarget(null)}
          onSubmit={(payload) => run(async () => {
            await refundOrder(refundTarget.id, { amount: payload.amount, method: payload.paymentMethod, notes: payload.notes, version: refundTarget.version });
            setRefundTarget(null);
          }, "Reembolso registado.")}
        />
      )}
      {cancelTarget && (
        <CancelModal
          order={cancelTarget}
          busy={busy}
          onClose={() => setCancelTarget(null)}
          onSubmit={(reason) => run(async () => {
            await cancelOrder(cancelTarget.id, reason);
            setCancelTarget(null);
          }, "Encomenda cancelada.")}
        />
      )}
      {deliverTarget && (
        <PaymentModal
          title="Entregar e marcar como pago"
          amountLabel="Valor em falta"
          defaultAmount={deliverTarget.outstanding}
          amountLocked
          busy={busy}
          onClose={() => setDeliverTarget(null)}
          onSubmit={(payload) => run(async () => {
            const paid = await registerPayment(deliverTarget.id, {
              amount: payload.amount,
              method: payload.paymentMethod,
              notes: payload.notes,
              version: deliverTarget.version,
            });
            await updateOrderStatus(paid.id, "DELIVERED", paid.version);
            setDeliverTarget(null);
          }, "Encomenda entregue e pagamento registado.")}
        />
      )}
    </>
  );

  return {
    busy,
    dialogs,
    pay: setPayTarget,
    refund: setRefundTarget,
    askCancel: setCancelTarget,
    deliver,
    changeStatus,
    duplicate,
    print: (order: Order) => print.openReceipt(order),
  };
}

function PaymentModal({
  title,
  amountLabel,
  defaultAmount,
  amountLocked = false,
  busy,
  onClose,
  onSubmit,
}: {
  title: string;
  amountLabel: string;
  defaultAmount: string;
  amountLocked?: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: { amount: string; paymentMethod: PaymentMethod; notes?: string | null }) => void;
}) {
  const [amount, setAmount] = useState(defaultAmount);
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethodValue.CASH);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (toCents(amount) <= 0) {
            setError("Indique um valor superior a zero.");
            return;
          }
          onSubmit({ amount: amount.replace(",", "."), paymentMethod: method, notes: notes.trim() || null });
        }}
      >
        <Field label={amountLabel} error={error}>
          <TextInput inputMode="decimal" value={amountLocked ? defaultAmount : amount} readOnly={amountLocked} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <p className="text-sm text-muted">Valor: {formatCurrency(amountLocked ? defaultAmount : amount)}</p>
        <Field label="Método de pagamento">
          <SelectInput value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)}>
            {Object.values(PaymentMethodValue).map((value) => <option key={value} value={value}>{PAYMENT_METHOD_LABEL[value]}</option>)}
          </SelectInput>
        </Field>
        <Field label="Notas">
          <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={busy}>Confirmar</Button>
        </div>
      </form>
    </Modal>
  );
}

function CancelModal({ order, busy, onClose, onSubmit }: { order: Order; busy: boolean; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const paid = toCents(order.amountPaid) > 0;
  return (
    <Modal title="Cancelar encomenda" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reason.trim()) {
            setError("Indique o motivo do cancelamento.");
            return;
          }
          onSubmit(reason.trim());
        }}
      >
        <p className="text-sm text-muted">A encomenda {order.paperNumber || order.orderNumber || order.id} deixa de entrar na produção e no valor ativo.</p>
        {paid && (
          <p className="rounded-xl bg-gold-50 px-3 py-2 text-sm text-ink">
            Aviso: já foram recebidos {formatCurrency(order.amountPaid)}. Pode cancelar na mesma; se for preciso, registe o reembolso depois.
          </p>
        )}
        <Field label="Motivo" error={error}>
          <TextArea value={reason} onChange={(event) => setReason(event.target.value)} required />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Voltar</Button>
          <Button type="submit" variant="danger" loading={busy}>Cancelar encomenda</Button>
        </div>
      </form>
    </Modal>
  );
}
