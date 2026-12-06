import type { DatePreset } from "@/utils/dates";
import { rangeForPreset } from "@/utils/dates";

const PRESETS: { id: DatePreset; label: string }[] = [
  { id: "today", label: "Hoje" },
  { id: "yesterday", label: "Ontem" },
  { id: "week", label: "Esta Semana" },
  { id: "month", label: "Este Mês" },
  { id: "year", label: "Este Ano" },
  { id: "custom", label: "Intervalo personalizado" },
];

export function DateRangeBar({
  preset,
  from,
  to,
  onChange,
}: {
  preset: DatePreset;
  from: string;
  to: string;
  onChange: (next: { preset: DatePreset; from: string; to: string }) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={preset === item.id ? "chip chip-active" : "chip"}
            onClick={() => {
              if (item.id === "custom") onChange({ preset: "custom", from, to });
              else {
                const range = rangeForPreset(item.id);
                onChange({ preset: item.id, ...range });
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {preset === "custom" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Desde</span>
            <input className="field-input" type="date" value={from} onChange={(event) => onChange({ preset: "custom", from: event.target.value, to })} />
          </label>
          <label className="block">
            <span className="field-label">Até</span>
            <input className="field-input" type="date" value={to} onChange={(event) => onChange({ preset: "custom", from, to: event.target.value })} />
          </label>
        </div>
      )}
    </div>
  );
}
