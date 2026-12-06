import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-sm text-muted">O endereço não corresponde a nenhuma área da aplicação.</p>
      <Link to="/" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-bordeaux px-4 font-semibold text-white">Ir para o painel</Link>
    </div>
  );
}
