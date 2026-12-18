import { useCallback, useEffect, useState } from "react";
import type { Role, User, UserWrite } from "@/types";
import { Role as Roles } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { usePageTitle } from "@/hooks/usePageTitle";
import { createUser, listUsers, setUserActive, updateUser } from "@/services/users";
import { getErrorMessage } from "@/utils/errors";
import { ROLE_LABEL } from "@/utils/labels";

const EMPTY: UserWrite = { name: "", username: "", email: "", password: "", role: "EMPLOYEE", active: true };

export function UsersPage() {
  const { user: current } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<UserWrite>(EMPTY);
  const [saving, setSaving] = useState(false);
  usePageTitle("Utilizadores");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listUsers({ search, size: 100 });
      setUsers(result.items);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function startEdit(user: User) {
    setEditing(user);
    setForm({ name: user.name, username: user.username, email: user.email, password: "", role: user.role, active: user.active });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim() || !form.username.trim() || !form.email.trim()) {
      toast.error("Indique o nome, o utilizador e o e-mail.");
      return;
    }
    if ((!editing || form.password) && !/^(?=.*[A-Za-z])(?=.*\d).{8,100}$/.test(form.password ?? "")) {
      toast.error(editing ? "A nova palavra-passe deve ter pelo menos 8 caracteres, incluindo letras e números." : "Indique uma palavra-passe com pelo menos 8 caracteres, incluindo letras e números.");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, password: form.password || undefined };
      if (editing) await updateUser(editing.id, payload);
      else await createUser(payload);
      toast.success(editing ? "Utilizador atualizado." : "Utilizador criado.");
      setOpen(false);
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(user: User) {
    if (current?.id === user.id && user.active) {
      toast.error("Não pode desativar a sua própria sessão a partir desta lista.");
      return;
    }
    const accepted = await confirm({
      title: user.active ? "Desativar conta" : "Ativar conta",
      message: user.active ? `${user.name} deixa de conseguir iniciar sessão.` : `${user.name} volta a poder iniciar sessão.`,
      confirmLabel: user.active ? "Desativar" : "Ativar",
      danger: user.active,
    });
    if (!accepted) return;
    try {
      await setUserActive(user.id, !user.active);
      toast.success("Estado da conta atualizado.");
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  return (
    <div>
      <PageHeader title="Gestão de Utilizadores" description="Apenas administradores criam contas. Não existe registo público." actions={<Button onClick={startCreate}>Novo utilizador</Button>} />
      <div className="panel mb-4 p-4">
        <Field label="Pesquisar"><TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou utilizador" /></Field>
      </div>
      {error && <p className="mb-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error}</p>}
      {loading ? <TableSkeleton /> : users.length === 0 ? <div className="panel"><EmptyState title="Sem utilizadores" /></div> : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Nome</th><th>Utilizador</th><th>E-mail</th><th>Função</th><th>Estado</th><th>Ações</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="font-semibold">{user.name}</td>
                  <td>{user.username}</td>
                  <td>{user.email || "-"}</td>
                  <td>{ROLE_LABEL[user.role]}</td>
                  <td>{user.active ? "Ativa" : "Inativa"}</td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <Button size="md" variant="secondary" onClick={() => startEdit(user)}>Editar</Button>
                      <Button size="md" variant={user.active ? "ghost" : "primary"} onClick={() => void toggle(user)}>{user.active ? "Desativar" : "Ativar"}</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <Modal title={editing ? "Editar utilizador" : "Novo utilizador"} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <Field label="Nome"><TextInput value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Utilizador"><TextInput value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="off" /></Field>
            <Field label="E-mail"><TextInput type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label={editing ? "Nova palavra-passe (opcional)" : "Palavra-passe"}>
              <TextInput type="password" value={form.password ?? ""} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" />
            </Field>
            <Field label="Função">
              <SelectInput value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })}>
                {Object.values(Roles).map((role) => <option key={role} value={role}>{ROLE_LABEL[role]}</option>)}
              </SelectInput>
            </Field>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
              Conta ativa
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button loading={saving} onClick={() => void save()}>Guardar</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
