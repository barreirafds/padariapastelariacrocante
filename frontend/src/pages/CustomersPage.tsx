import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileDown } from "lucide-react";
import type { Customer } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePageTitle } from "@/hooks/usePageTitle";
import { exportCustomersCsv, listCustomers } from "@/services/customers";
import { downloadBlob } from "@/utils/csv";
import { formatDate } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { formatCurrency } from "@/utils/money";
import { formatPhone } from "@/utils/phone";

export function CustomersPage() {
  const admin = useAuth().hasRole("ADMIN");
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 300);
  const [consent, setConsent] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(0);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  usePageTitle("Clientes");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listCustomers({
        search: debounced,
        marketingConsent: consent === "" ? "" : consent === "true",
        page,
        size: 20,
      });
      setCustomers(result.items);
      setTotal(result.total);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [consent, debounced, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function exportCsv() {
    try {
      const blob = await exportCustomersCsv();
      downloadBlob(blob, "clientes.csv");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Pesquisa por nome, telefone ou e-mail."
        actions={
          <>
            <Button onClick={() => navigate("/encomendas/nova")}>Nova encomenda</Button>
            {admin && <Button variant="secondary" icon={<FileDown className="h-4 w-4" />} onClick={() => void exportCsv()}>Exportar CSV</Button>}
          </>
        }
      />
      <div className="panel mb-4 grid gap-3 p-4 md:grid-cols-[1fr_240px]">
        <Field label="Pesquisar"><TextInput value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Nome, telefone ou e-mail" /></Field>
        <Field label="Consentimento de marketing">
          <SelectInput value={consent} onChange={(event) => { setConsent(event.target.value as "" | "true" | "false"); setPage(0); }}>
            <option value="">Todos</option>
            <option value="true">Com consentimento</option>
            <option value="false">Sem consentimento</option>
          </SelectInput>
        </Field>
      </div>
      {error && <p className="mb-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error}</p>}
      {loading ? <TableSkeleton /> : customers.length === 0 ? <div className="panel"><EmptyState title="Sem clientes" message="Nenhum cliente corresponde à pesquisa." /></div> : (
        <>
          <div className="panel hidden overflow-x-auto md:block">
            <table className="data-table">
              <thead>
                <tr><th>Nome</th><th>Telefone</th><th>E-mail</th><th>Encomendas</th><th>Total</th><th>Última compra</th><th>Marketing</th><th></th></tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="font-semibold">{customer.name}</td>
                    <td>{formatPhone(customer.phone)}</td>
                    <td>{customer.email || "-"}</td>
                    <td>{customer.orderCount}</td>
                    <td>{formatCurrency(customer.totalOrderValue)}</td>
                    <td>{formatDate(customer.lastOrderAt)}</td>
                    <td>{customer.marketingConsent ? "Sim" : "Não"}</td>
                    <td><Link className="font-semibold text-bordeaux" to={`/clientes/${customer.id}`}>Abrir</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {customers.map((customer) => (
              <Link key={customer.id} to={`/clientes/${customer.id}`} className="panel block p-4">
                <p className="text-lg font-semibold">{customer.name}</p>
                <p className="text-sm text-muted">{formatPhone(customer.phone)}</p>
                <p className="mt-2 text-sm">{customer.orderCount} encomendas · {formatCurrency(customer.totalOrderValue)}</p>
              </Link>
            ))}
          </div>
          <div className="mt-4"><Pagination page={page} size={20} total={total} onPage={setPage} /></div>
        </>
      )}
    </div>
  );
}
