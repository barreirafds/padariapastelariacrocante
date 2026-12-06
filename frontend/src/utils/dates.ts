import { format } from "date-fns";
import { pt } from "date-fns/locale";

const TIME_ZONE = "Europe/Lisbon";

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((item) => item.type === type)?.value ?? "";
}

export function lisbonParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return {
    year: part(parts, "year"),
    month: part(parts, "month"),
    day: part(parts, "day"),
    hour: part(parts, "hour"),
    minute: part(parts, "minute"),
    second: part(parts, "second"),
  };
}

export function lisbonToday(): string {
  const now = lisbonParts(new Date());
  return `${now.year}-${now.month}-${now.day}`;
}

export function addCalendarDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function startOfWeek(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const diff = weekday === 0 ? 6 : weekday - 1;
  return addCalendarDays(isoDate, -diff);
}

export function endOfWeek(isoDate: string): string {
  return addCalendarDays(startOfWeek(isoDate), 6);
}

export function startOfMonth(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

export function endOfMonth(isoDate: string): string {
  const [year, month] = isoDate.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${isoDate.slice(0, 7)}-${String(last).padStart(2, "0")}`;
}

export function startOfYear(isoDate: string): string {
  return `${isoDate.slice(0, 4)}-01-01`;
}

export function endOfYear(isoDate: string): string {
  return `${isoDate.slice(0, 4)}-12-31`;
}

export type DatePreset = "today" | "yesterday" | "week" | "month" | "year" | "custom";

export function rangeForPreset(preset: Exclude<DatePreset, "custom">, today = lisbonToday()): { from: string; to: string } {
  if (preset === "today") return { from: today, to: today };
  if (preset === "yesterday") {
    const day = addCalendarDays(today, -1);
    return { from: day, to: day };
  }
  if (preset === "week") return { from: startOfWeek(today), to: endOfWeek(today) };
  if (preset === "month") return { from: startOfMonth(today), to: endOfMonth(today) };
  return { from: startOfYear(today), to: endOfYear(today) };
}

function lisbonOffsetMinutes(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    timeZoneName: "shortOffset",
    hour: "2-digit",
  }).formatToParts(date);
  const zone = parts.find((item) => item.type === "timeZoneName")?.value ?? "GMT";
  const match = zone.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;
  const sign = match[1] === "+" ? 1 : -1;
  return sign * (Number(match[2]) * 60 + Number(match[3] ?? 0));
}

export function parseApiDate(value: string): Date {
  if (!value) return new Date(Number.NaN);
  if (/[zZ]$/.test(value) || /[+-]\d{2}:\d{2}$/.test(value)) return new Date(value);
  const normalized = value.length === 16 ? `${value}:00` : value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return parseLisbonLocal(`${normalized}T00:00:00`);
  return parseLisbonLocal(normalized);
}

export function parseLisbonLocal(value: string): Date {
  const [datePart, timePart = "00:00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute, second = 0] = timePart.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset = lisbonOffsetMinutes(new Date(utcGuess));
  const utc = Date.UTC(year, month - 1, day, hour, minute, second) - offset * 60_000;
  const offsetAfter = lisbonOffsetMinutes(new Date(utc));
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - offsetAfter * 60_000);
}

function wallClock(date: Date): Date {
  const parts = lisbonParts(date);
  return new Date(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(wallClock(date), "dd/MM/yyyy", { locale: pt });
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(wallClock(date), "HH:mm", { locale: pt });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(wallClock(date), "dd/MM/yyyy HH:mm", { locale: pt });
}

export function formatLongDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return format(new Date(year, month - 1, day), "d 'de' MMMM 'de' yyyy", { locale: pt });
}

export function splitDateTime(value: string | null | undefined): { date: string; time: string } {
  if (!value) return { date: "", time: "" };
  const date = parseApiDate(value);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  const parts = lisbonParts(date);
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function isOverdue(pickupDateTime: string, status: string, overdueMinutes: number, now = new Date()): boolean {
  if (status === "DELIVERED" || status === "CANCELLED") return false;
  const pickup = parseApiDate(pickupDateTime);
  if (Number.isNaN(pickup.getTime())) return false;
  return now.getTime() >= pickup.getTime() + overdueMinutes * 60_000;
}

export function monthDay(isoDate: string): string {
  return isoDate.slice(5);
}

export function isWithinSeason(isoDate: string, start: string | null, end: string | null): boolean {
  if (!start || !end || !isoDate) return true;
  const day = monthDay(isoDate);
  const startDay = start.length > 5 ? start.slice(5) : start;
  const endDay = end.length > 5 ? end.slice(5) : end;
  if (startDay <= endDay) return day >= startDay && day <= endDay;
  return day >= startDay || day <= endDay;
}

export function timeInRange(time: string, from?: string, to?: string): boolean {
  if (from && time < from) return false;
  if (to && time > to) return false;
  return true;
}
