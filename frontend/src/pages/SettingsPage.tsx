import { useEffect, useState } from "react";
import type { AppSettings, AuditLog, OrderStatus, PrintFormat } from "@/types";
import { OrderStatus as Statuses, PrintFormat as Formats } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { usePageTitle } from "@/hooks/usePageTitle";
import { changePassword } from "@/services/auth";
import { listAuditLogs, updateSettings } from "@/services/settings";
import { formatDateTime } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { ORDER_STATUS_LABEL, auditActionLabel, entityTypeLabel } from "@/utils/labels";

const TABS = ["Negócio", "Encomendas", "Impressão", "Aplicação", "Auditoria"] as const;

export function SettingsPage() {
  const { settings, loading, replace } = useSettings();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Negócio");
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logsError, setLogsError] = useState("");
  usePageTitle("Definições");

  useEffect(() => setForm(settings), [settings]);

  useEffect(() => {
    if (tab !== "Auditoria") return;
    listAuditLogs().then((result) => setLogs(result.items)).catch((error) => setLogsError(getErrorMessage(error)));
  }, [tab]);

  function patch<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const saved = await updateSettings(form);
      replace(saved);
      toast.success("Definições guardadas.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function savePassword() {
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,100}$/.test(newPassword)) {
      toast.error("A palavra-passe deve ter pelo menos 8 caracteres, incluindo letras e números.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      await refresh();
      toast.success("Palavra-passe alterada.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading && !form.businessName) return <PageSkeleton />;

  return (
    <div>
      <PageHeader title="Definições" description="Dados do negócio, regras de encomenda e impressão." />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((item) => <button key={item} type="button" className={tab === item ? "chip chip-active" : "chip"} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      {tab === "Negócio" && (
        <section className="panel grid gap-3 p-4 md:grid-cols-2">
          <Field label="Nome"><TextInput value={form.businessName} onChange={(event) => patch("businessName", event.target.value)} /></Field>
          <Field label="NIF"><TextInput value={form.taxNumber} onChange={(event) => patch("taxNumber", event.target.value)} /></Field>
          <Field label="Telefone"><TextInput value={form.telephone} onChange={(event) => patch("telephone", event.target.value)} /></Field>
          <Field label="Telemóvel"><TextInput value={form.mobile} onChange={(event) => patch("mobile", event.target.value)} /></Field>
          <Field label="E-mail"><TextInput value={form.email} onChange={(event) => patch("email", event.target.value)} /></Field>
          <Field label="Slogan"><TextInput value={form.slogan} onChange={(event) => patch("slogan", event.target.value)} /></Field>
          <div className="md:col-span-2">
            <Field label="Morada" hint={form.address ? undefined : "A morada fica vazia até ser configurada."}>
              <TextArea value={form.address} onChange={(event) => patch("address", event.target.value)} placeholder="Morada por configurar" />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Logótipo">
              <div className="flex flex-wrap items-center gap-3">
                <img src="/logo-mark.png" alt="Logótipo da Pastelaria Crocante" className="h-16 w-16 rounded-full bg-cream object-contain" />
                <p className="text-sm text-muted">Os documentos usam o logótipo da pastelaria. A morada só aparece depois de ser preenchida.</p>
              </div>
            </Field>
          </div>
        </section>
      )}
      {tab === "Encomendas" && (
        <section className="panel grid gap-3 p-4 md:grid-cols-2">
          <Field label="Estado inicial">
            <SelectInput value={form.defaultOrderStatus} onChange={(event) => patch("defaultOrderStatus", event.target.value as OrderStatus)}>
              {Object.values(Statuses).map((status) => <option key={status} value={status}>{ORDER_STATUS_LABEL[status]}</option>)}
            </SelectInput>
          </Field>
          <Field label="Minutos até atraso"><TextInput inputMode="numeric" value={form.overdueMinutes} onChange={(event) => patch("overdueMinutes", Number(event.target.value) || 0)} /></Field>
          <Field label="Limiar da caução (€)"><TextInput inputMode="decimal" value={form.depositThreshold} onChange={(event) => patch("depositThreshold", event.target.value)} /></Field>
          <Field label="Percentagem da caução"><TextInput inputMode="decimal" value={form.depositPercentage} onChange={(event) => patch("depositPercentage", event.target.value)} /></Field>
          <Field label="Prefixo do número"><TextInput value={form.orderNumberPrefix} onChange={(event) => patch("orderNumberPrefix", event.target.value)} /></Field>
          <Field label="Fuso horário"><TextInput value={form.timezone} onChange={(event) => patch("timezone", event.target.value)} /></Field>
          <label className="flex min-h-12 items-center gap-3 md:col-span-2">
            <input type="checkbox" checked={form.seasonalPeriodEnabled} onChange={(event) => patch("seasonalPeriodEnabled", event.target.checked)} />
            Restringir o período de encomendas sazonais
          </label>
          <Field label="Início do período"><TextInput value={form.seasonalPeriodStart ?? ""} onChange={(event) => patch("seasonalPeriodStart", event.target.value)} placeholder="12-02" /></Field>
          <Field label="Fim do período"><TextInput value={form.seasonalPeriodEnd ?? ""} onChange={(event) => patch("seasonalPeriodEnd", event.target.value)} placeholder="12-21" /></Field>
        </section>
      )}
      {tab === "Impressão" && (
        <section className="panel grid gap-3 p-4 md:grid-cols-2">
          <Field label="Formato predefinido">
            <SelectInput value={form.printFormat} onChange={(event) => patch("printFormat", event.target.value as PrintFormat)}>
              <option value={Formats.MM58}>58 mm</option>
              <option value={Formats.MM80}>80 mm</option>
              <option value={Formats.A4}>A4</option>
            </SelectInput>
          </Field>
          <div className="space-y-2">
            <Check label="Mostrar logótipo" checked={form.showLogoOnReceipt} onChange={(checked) => patch("showLogoOnReceipt", checked)} />
            <Check label="Cópia do cliente" checked={form.enableCustomerCopy} onChange={(checked) => patch("enableCustomerCopy", checked)} />
            <Check label="Cópia interna" checked={form.enableInternalCopy} onChange={(checked) => patch("enableInternalCopy", checked)} />
            <Check label="Cópia de produção" checked={form.enableProductionCopy} onChange={(checked) => patch("enableProductionCopy", checked)} />
          </div>
          <div className="md:col-span-2">
            <Field label="Rodapé do talão" hint="Pode usar uma mensagem de Natal ou uma mensagem geral.">
              <TextArea value={form.receiptFooter} onChange={(event) => patch("receiptFooter", event.target.value)} />
            </Field>
            <p className="mt-2 text-xs text-muted">O talão inclui sempre a frase «Este documento não serve de fatura.»</p>
          </div>
        </section>
      )}
      {tab === "Aplicação" && (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="panel space-y-3 p-4">
            <Field label="Idioma" hint="Toda a interface está em português de Portugal.">
              <SelectInput value="pt-PT" onChange={() => patch("language", "pt-PT")}>
                <option value="pt-PT">Português (Portugal)</option>
              </SelectInput>
            </Field>
            <Field label="Tema">
              <SelectInput value={form.theme === "dark" ? "dark" : "light"} onChange={(event) => patch("theme", event.target.value)}>
                <option value="light">Claro</option>
                <option value="dark">Escuro</option>
              </SelectInput>
            </Field>
            <p className="text-sm text-muted">Sessão atual: {user?.name} ({user?.username}). A gestão de contas está em Utilizadores.</p>
          </div>
          <div className="panel space-y-3 p-4">
            <h2 className="font-semibold">Alterar palavra-passe</h2>
            <Field label="Palavra-passe atual"><TextInput type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" /></Field>
            <Field label="Nova palavra-passe"><TextInput type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" /></Field>
            <Button variant="secondary" loading={saving} onClick={() => void savePassword()}>Atualizar palavra-passe</Button>
          </div>
        </section>
      )}
      {tab === "Auditoria" && (
        <section className="panel overflow-x-auto">
          {logsError && <p className="p-4 text-sm text-status-red">{logsError}</p>}
          {logs.length === 0 && !logsError ? <p className="p-4 text-sm text-muted">Sem movimentos de auditoria.</p> : (
            <table className="data-table">
              <thead><tr><th>Data</th><th>Utilizador</th><th>Ação</th><th>Entidade</th><th>Detalhe</th></tr></thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatDateTime(log.createdAt)}</td>
                    <td>{log.userName}</td>
                    <td>{auditActionLabel(log.action)}</td>
                    <td>{entityTypeLabel(log.entityType)} {log.entityId}</td>
                    <td className="max-w-xs truncate">{log.changes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {tab !== "Auditoria" && tab !== "Aplicação" && (
        <div className="mt-4"><Button loading={saving} onClick={() => void save()}>Guardar definições</Button></div>
      )}
      {tab === "Aplicação" && <div className="mt-4"><Button loading={saving} onClick={() => void save()}>Guardar definições da aplicação</Button></div>}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}
