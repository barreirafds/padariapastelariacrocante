import { useState } from "react";
import type { ReportResult, ReportType } from "@/types";
import { ReportType as ReportTypes } from "@/types";
import { DateRangeBar } from "@/components/ui/DateRangeBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/contexts/ToastContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { exportReport, getReport, reportTitle } from "@/services/reports";
import { downloadBlob, downloadText, toCsv } from "@/utils/csv";
import { rangeForPreset, type DatePreset } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";

const OPTIONS: { id: ReportType; label: string }[] = [
  { id: ReportTypes.DAILY_ORDERS, label: "Encomendas diárias" },
  { id: ReportTypes.MONTHLY_SALES, label: "Vendas mensais" },
  { id: ReportTypes.ANNUAL_SALES, label: "Vendas anuais" },
  { id: ReportTypes.PAYMENTS, label: "Pagamentos recebidos" },
  { id: ReportTypes.OUTSTANDING, label: "Valores em falta" },
  { id: ReportTypes.PRODUCT_SALES, label: "Vendas por produto" },
  { id: ReportTypes.CUSTOMERS, label: "Clientes" },
  { id: ReportTypes.PRODUCTION, label: "Produção" },
  { id: ReportTypes.CANCELLED, label: "Encomendas canceladas" },
];

const initial = rangeForPreset("month");

export function ReportsPage() {
  const toast = useToast();
  const [type, setType] = useState<ReportType>(ReportTypes.DAILY_ORDERS);
  const [preset, setPreset] = useState<DatePreset>("month");
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  usePageTitle("Relatórios");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      setReport(await getReport(type, from, to));
    } catch (caught) {
      setReport(null);
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function exportFile(format: "csv" | "pdf") {
    try {
      const blob = await exportReport(type, from, to, format);
      if (blob.type.includes("json")) throw new Error("formato");
      downloadBlob(blob, `${type.toLowerCase()}-${from}-${to}.${format}`);
      return;
    } catch (caught) {
      if (!report) {
        toast.error(getErrorMessage(caught));
        return;
      }
      if (format === "csv") {
        downloadText(toCsv(report.rows, report.columns), `${type.toLowerCase()}-${from}-${to}.csv`);
        toast.info("CSV gerado a partir do relatório apresentado.");
        return;
      }
      document.body.classList.add("printing-report");
      window.print();
      document.body.classList.remove("printing-report");
    }
  }

  return (
    <div>
      <PageHeader title="Relatórios" description="Consultas de gestão. A exportação financeira está reservada a administradores." />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="panel p-2">
          {OPTIONS.map((option) => (
            <button key={option.id} type="button" className={type === option.id ? "chip chip-active mb-2 w-full" : "chip mb-2 w-full"} onClick={() => setType(option.id)}>
              {option.label}
            </button>
          ))}
        </aside>
        <section className="space-y-4">
          <div className="panel space-y-4 p-4">
            <DateRangeBar preset={preset} from={from} to={to} onChange={(next) => { setPreset(next.preset); setFrom(next.from); setTo(next.to); }} />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void generate()} loading={loading}>Gerar relatório</Button>
              <Button variant="secondary" disabled={!report} onClick={() => void exportFile("csv")}>Exportar CSV</Button>
              <Button variant="secondary" disabled={!report} onClick={() => void exportFile("pdf")}>Exportar PDF</Button>
            </div>
          </div>
          {error && <p className="rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error}</p>}
          {loading && <TableSkeleton />}
          {report && (
            <article className="panel overflow-x-auto p-4 report-print">
              <h2 className="mb-1 text-lg font-semibold">{report.title || reportTitle(type)}</h2>
              <p className="mb-3 text-sm text-muted">{from} - {to}</p>
              {report.summary.length > 0 && (
                <dl className="mb-4 grid gap-2 sm:grid-cols-3">
                  {report.summary.map((item) => <div key={item.label} className="rounded-xl bg-cream px-3 py-2"><dt className="text-xs text-muted">{item.label}</dt><dd className="font-semibold">{item.value}</dd></div>)}
                </dl>
              )}
              {report.rows.length === 0 ? <EmptyState title="Sem linhas" message="O relatório não devolveu registos neste intervalo." /> : (
                <table className="data-table">
                  <thead>
                    <tr>{report.columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, index) => (
                      <tr key={index}>{report.columns.map((column) => <td key={column.key}>{row[column.key] ?? "-"}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              )}
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
