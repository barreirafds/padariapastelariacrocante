import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { FullScreenLoader } from "@/components/ui/Skeleton";
import { usePageTitle } from "@/hooks/usePageTitle";
import { getErrorMessage } from "@/utils/errors";

export function LoginPage() {
  const { user, loading, login, bootMessage, bootFailed, retryBoot } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  usePageTitle("Iniciar sessão");

  if (loading) return <FullScreenLoader message={bootMessage} />;
  if (user) return <Navigate to="/" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    if (!username.trim() || !password) {
      setError("Indique o utilizador e a palavra-passe.");
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
    } catch (caught) {
      setError(getErrorMessage(caught, "Não foi possível iniciar sessão."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="flex flex-col justify-between bg-ink px-8 py-10 text-white">
        <img src="/logo-mark.png" alt="Pastelaria Crocante" className="h-28 w-28 rounded-full bg-white object-contain" />
        <div>
          <p className="font-display text-5xl leading-none text-gold sm:text-6xl">Pastelaria Crocante</p>
          <p className="mt-4 max-w-md text-lg text-white/75">A diferença da Qualidade</p>
          <p className="mt-6 max-w-sm text-sm text-white/60">Gestão de encomendas, produção e pagamentos para o balcão.</p>
        </div>
        <p className="text-xs uppercase tracking-[0.18em] text-white/40">Gestão de encomendas</p>
      </section>
      <section className="flex items-center justify-center bg-cream px-5 py-12">
        <form className="panel w-full max-w-md p-6 sm:p-8" onSubmit={onSubmit}>
          <h1 className="text-2xl font-semibold text-ink">Iniciar sessão</h1>
          <p className="mt-1 text-sm text-muted">Acesso reservado à equipa da pastelaria.</p>
          {bootFailed && (
            <div className="mt-4 rounded-xl bg-status-red-50 px-3 py-3 text-sm text-status-red" role="alert">
              <p>Não foi possível ligar ao servidor. Depois de algum tempo sem uso, o servidor pode demorar a iniciar.</p>
              <button type="button" className="mt-2 font-semibold underline" onClick={() => void retryBoot()}>
                Tentar novamente
              </button>
            </div>
          )}
          <div className="mt-6 space-y-4">
            <Field label="Utilizador" htmlFor="username">
              <TextInput id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
            </Field>
            <Field label="Palavra-passe" htmlFor="password">
              <TextInput id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </Field>
            {error && <p className="rounded-xl bg-status-red-50 px-3 py-2 text-sm text-status-red" role="alert">{error}</p>}
            <Button type="submit" className="w-full" loading={submitting}>Iniciar sessão</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
