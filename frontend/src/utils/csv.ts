export function toCsv(rows: Record<string, unknown>[], columns?: { key: string; label: string }[]): string {
  const cols = columns ?? Object.keys(rows[0] ?? {}).map((key) => ({ key, label: key }));
  const escape = (value: unknown) => {
    const text = value == null ? "" : String(value);
    if (/[;"\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const header = cols.map((column) => escape(column.label)).join(";");
  const body = rows.map((row) => cols.map((column) => escape(row[column.key])).join(";")).join("\n");
  return `${header}\n${body}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(text: string, filename: string, mime = "text/csv;charset=utf-8") {
  downloadBlob(new Blob([`\uFEFF${text}`], { type: mime }), filename);
}
