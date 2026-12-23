import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { CustomerProfile, MarketingChannel } from "@/types";
import { MarketingChannel as Channels } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { PaymentBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { usePageTitle } from "@/hooks/usePageTitle";
import { anonymizeCustomer, exportCustomerGdpr, getCustomerProfile, updateCustomer, updateMarketingConsent } from "@/services/customers";
import { downloadBlob } from "@/utils/csv";
import { formatDate, formatDateTime } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { PAYMENT_METHOD_LABEL } from "@/utils/labels";
import { formatCurrency } from "@/utils/money";
import { formatPhone, normalizePhone } from "@/utils/phone";

const CHANNEL_LABEL: Record<MarketingChannel, string> = {
  SMS: "SMS",
  EMAIL: "E-mail",
  WHATSAPP: "WhatsApp",
  PHONE: "Telefone",
};

export function CustomerProfilePage() {
  const { id } = useParams();
  const admin = useAuth().hasRole("ADMIN");
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nif, setNif] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [channels, setChannels] = useState<MarketingChannel[]>([]);
  usePageTitle(profile?.name || "Cliente");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const next = await getCustomerProfile(Number(id));
      setProfile(next);
      setName(next.name);
      setPhone(next.phone || "");
      setEmail(next.email);
      setNif(next.nif ?? "");
      setAddress(next.address ?? "");
      setNotes(next.notes);
      setChannels(next.marketingChannels);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveProfile() {
    if (!profile) return;
    const phoneDigits = normalizePhone(phone);
    if (phoneDigits.length > 0 && phoneDigits.length < 9) {
      toast.error("Indique um número de telefone válido.");
      return;
    }
    setSaving(true);
    try {
      await updateCustomer(profile.id, {
        name: name.trim(),
        phone: phoneDigits,
        email: email.trim() || null,
        nif,
        address,
        notes,
        active: profile.active,
      });
      toast.success("Dados do cliente atualizados.");
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function saveConsent(granted: boolean) {
    if (!profile) return;
    try {
      await updateMarketingConsent(profile.id, granted, granted ? channels : []);
      toast.success(granted ? "Consentimento registado." : "Consentimento revogado.");
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  async function exportData() {
    if (!profile) return;
    try {
      const blob = await exportCustomerGdpr(profile.id);
      downloadBlob(blob, `cliente-${profile.id}.json`);
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  async function anonymize() {
    if (!profile) return;
    const accepted = await confirm({
      title: "Anonimizar cliente",
      message: "Os dados pessoais serão anonimizados. As encomendas podem ser conservadas por obrigação legal, sem identificação do cliente. Esta ação não pode ser desfeita.",
      confirmLabel: "Anonimizar",
      danger: true,
    });
    if (!accepted) return;
    try {
      await anonymizeCustomer(profile.id);
      toast.success("Dados pessoais anonimizados.");
      navigate("/clientes");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  if (loading) return <PageSkeleton />;
  if (error || !profile) return <p className="rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error || "Cliente não encontrado."}</p>;

  const average = profile.orders.length
    ? profile.averageOrderValue
    : profile.averageOrderValue;

  return (
    <div className="space-y-4">
      <PageHeader title={profile.name} description={formatPhone(profile.phone)} actions={<Link to="/clientes" className="text-sm font-semibold text-bordeaux">Voltar à lista</Link>} />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Encomendas" value={String(profile.orderCount)} />
        <Metric label="Total encomendado" value={formatCurrency(profile.totalOrderValue)} />
        <Metric label="Total pago" value={formatCurrency(profile.totalPaid)} />
        <Metric label="Valor médio" value={formatCurrency(average)} />
      </section>
      <section className="panel space-y-3 p-4">
        <h2 className="font-semibold">Dados do cliente</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Nome"><TextInput value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <Field label="Telefone (opcional)"><TextInput inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" /></Field>
          <Field label="E-mail"><TextInput value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <Field label="NIF"><TextInput value={nif} onChange={(event) => setNif(event.target.value)} /></Field>
          <div className="md:col-span-2"><Field label="Morada"><TextInput value={address} onChange={(event) => setAddress(event.target.value)} /></Field></div>
          <div className="md:col-span-2"><Field label="Notas"><TextArea value={notes} onChange={(event) => setNotes(event.target.value)} /></Field></div>
        </div>
        <p className="text-xs text-muted">Cliente desde {formatDate(profile.createdAt)}. Última encomenda: {formatDate(profile.lastOrderAt)}.</p>
        <Button loading={saving} onClick={() => void saveProfile()}>Guardar correção</Button>
      </section>
      <section className="panel space-y-3 p-4">
        <h2 className="font-semibold">Consentimento de marketing</h2>
        <p className="text-sm text-muted">O consentimento é opcional e fica registado na ficha do cliente, separado dos dados da encomenda. {profile.marketingChannels.length ? `Canais: ${profile.marketingChannels.join(", ")}.` : "Ainda não há consentimento registado."}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.values(Channels).map((channel) => (
            <label key={channel} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3">
              <input
                type="checkbox"
                checked={channels.includes(channel)}
                onChange={() => setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel])}
              />
              {CHANNEL_LABEL[channel]}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void saveConsent(true)} disabled={channels.length === 0}>Registar consentimento</Button>
          <Button variant="secondary" onClick={() => void saveConsent(false)}>Revogar consentimento</Button>
        </div>
      </section>
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">Produtos favoritos</h2>
        {profile.favourites.length === 0 ? <EmptyState title="Sem histórico suficiente" message="Os produtos mais pedidos aparecem depois das primeiras encomendas." /> : (
          <ul className="divide-y divide-line">
            {profile.favourites.map((favourite) => (
              <li key={favourite.productId} className="flex items-center justify-between py-3 text-sm">
                <span className="font-semibold">{favourite.productName}</span>
                <span className="text-muted">{favourite.timesOrdered} encomendas · {favourite.totalQuantity} un.</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">Histórico de encomendas</h2>
        {profile.orders.length === 0 ? <EmptyState title="Sem encomendas" /> : (
          <ul className="divide-y divide-line">
            {profile.orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <Link className="font-semibold text-bordeaux" to={`/encomendas/${order.id}`}>
                    {order.paperNumber ? `${order.paperNumber} · ${order.orderNumber || `#${order.id}`}` : (order.orderNumber || `#${order.id}`)}
                  </Link>
                  <p className="text-muted">{formatDateTime(order.pickupDateTime)} · {formatCurrency(order.total)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={order.status} overdue={order.overdue} />
                  <PaymentBadge status={order.paymentStatus} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">Pagamentos</h2>
        {profile.payments.length === 0 ? <p className="text-sm text-muted">Sem pagamentos associados a esta ficha.</p> : (
          <ul className="divide-y divide-line">
            {profile.payments.map((payment) => (
              <li key={payment.id} className="flex justify-between py-3 text-sm">
                <span>{formatDateTime(payment.createdAt)} · {PAYMENT_METHOD_LABEL[payment.paymentMethod]}</span>
                <span className="font-semibold">{payment.transactionType === "REFUND" ? "-" : ""}{formatCurrency(payment.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel space-y-3 p-4">
        <h2 className="font-semibold">Privacidade</h2>
        <p className="text-sm text-muted">Pode exportar os dados pessoais, corrigi-los no formulário acima ou pedir a anonimização, respeitando as obrigações de conservação.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void exportData()}>Exportar dados</Button>
          {admin && <Button variant="danger" onClick={() => void anonymize()}>Anonimizar dados</Button>}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="panel p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-xl font-semibold">{value}</p></article>;
}
