import { Button } from "@/components/ui/Button";

export function Pagination({
  page,
  size,
  total,
  onPage,
}: {
  page: number;
  size: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (total <= size) return <p className="px-1 text-sm text-muted">{total} registos</p>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        Página {page + 1} de {pages} · {total} registos
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="md" disabled={page <= 0} onClick={() => onPage(page - 1)}>Anterior</Button>
        <Button variant="secondary" size="md" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Seguinte</Button>
      </div>
    </div>
  );
}
