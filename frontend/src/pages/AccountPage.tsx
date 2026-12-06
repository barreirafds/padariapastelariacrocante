import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";
import { changePassword } from "@/services/auth";
import { getErrorMessage } from "@/utils/errors";
import { ROLE_LABEL } from "@/utils/labels";

export function AccountPage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  usePageTitle("A minha conta");

  async function save() {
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

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="A minha conta" description={user ? `${user.name} · ${ROLE_LABEL[user.role]}` : ""} />
      <section className="panel space-y-4 p-4">
        <p className="text-sm text-muted">Utilizador: {user?.username}</p>
        <Field label="Palavra-passe atual">
          <TextInput type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        </Field>
        <Field label="Nova palavra-passe">
          <TextInput type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        </Field>
        <Button loading={saving} onClick={() => void save()}>Atualizar palavra-passe</Button>
      </section>
    </div>
  );
}
