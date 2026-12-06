import { Link } from "react-router-dom";
import { ShieldOff } from "lucide-react";

export function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <ShieldOff className="mx-auto h-10 w-10 text-bordeaux" aria-hidden="true" />
      <h1 className="mt-3 text-2xl font-semibold">Sem permissão</h1>
      <p className="mt-2 text-sm text-muted">A sua conta não pode aceder a esta página.</p>
      <Link to="/" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-bordeaux px-4 font-semibold text-white">Voltar ao painel</Link>
    </div>
  );
}
