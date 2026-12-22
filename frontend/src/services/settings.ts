import type { AppSettings, AuditLog, PageResult } from "@/types";
import { api } from "@/services/api";
import { normalizeAudit, normalizePage, normalizeSettings } from "@/services/normalize";

const PRINT_KEY = "crocante-print-settings";
const PRINT_PREFS_VERSION = 2;

const PRINT_FIELDS = [
  "receiptFooter",
  "printFormat",
  "showLogoOnReceipt",
  "enableCustomerCopy",
  "enableInternalCopy",
  "enableProductionCopy",
  "seasonalPeriodEnabled",
  "seasonalPeriodStart",
  "seasonalPeriodEnd",
  "orderNumberPrefix",
  "defaultOrderStatus",
  "language",
  "theme",
  "email",
] as const;

function readPrintPrefs(): Partial<AppSettings> {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRINT_KEY) || "{}") as Partial<AppSettings> & { prefsVersion?: number };
    if (!parsed || typeof parsed !== "object") return {};
    // Older saves kept the internal copy on by default and printed a second sheet.
    if (parsed.prefsVersion !== PRINT_PREFS_VERSION) {
      const rest = { ...parsed };
      delete rest.enableInternalCopy;
      delete rest.prefsVersion;
      return rest;
    }
    const rest = { ...parsed };
    delete rest.prefsVersion;
    return rest;
  } catch {
    return {};
  }
}

function writePrintPrefs(settings: AppSettings) {
  const prefs: Partial<AppSettings> & { prefsVersion: number } = { prefsVersion: PRINT_PREFS_VERSION };
  for (const field of PRINT_FIELDS) prefs[field] = settings[field] as never;
  localStorage.setItem(PRINT_KEY, JSON.stringify(prefs));
}

function withLocalPrefs(settings: AppSettings): AppSettings {
  return { ...settings, ...readPrintPrefs(), logoUrl: "/logo-mark.png", language: "pt-PT" };
}

export async function getSettings(): Promise<AppSettings> {
  const { data } = await api.get("/settings");
  return withLocalPrefs(normalizeSettings(data));
}

function splitMonthDay(value: string | null | undefined, fallbackMonth: number, fallbackDay: number) {
  const match = String(value ?? "").trim().match(/^(\d{1,2})-(\d{1,2})$/);
  if (!match) return { month: fallbackMonth, day: fallbackDay };
  return { month: Number(match[1]), day: Number(match[2]) };
}

export async function updateSettings(payload: AppSettings): Promise<AppSettings> {
  const next = { ...payload, language: "pt-PT" };
  writePrintPrefs(next);
  const start = splitMonthDay(next.seasonalPeriodStart, 12, 2);
  const end = splitMonthDay(next.seasonalPeriodEnd, 12, 21);
  const { data } = await api.put("/settings", {
    businessName: next.businessName,
    nif: next.taxNumber,
    phone: next.telephone,
    mobile: next.mobile,
    slogan: next.slogan,
    timezone: next.timezone || "Europe/Lisbon",
    depositThreshold: next.depositThreshold,
    depositPercentage: next.depositPercentage,
    overdueMinutes: next.overdueMinutes,
    address: next.address || null,
    email: next.email || null,
    logoUrl: next.logoUrl,
    receiptFooter: next.receiptFooter,
    orderPrefix: next.orderNumberPrefix,
    defaultPrintFormat: next.printFormat === "MM58" ? "MM58" : next.printFormat === "MM80" ? "MM80" : "A4",
    showLogoOnReceipt: next.showLogoOnReceipt,
    seasonalOrdersEnabled: next.seasonalPeriodEnabled,
    seasonalStartMonth: start.month,
    seasonalStartDay: start.day,
    seasonalEndMonth: end.month,
    seasonalEndDay: end.day,
  });
  return withLocalPrefs(normalizeSettings(data));
}

export async function listAuditLogs(page = 0, size = 30): Promise<PageResult<AuditLog>> {
  const { data } = await api.get("/audit", { params: { page, size, sort: "createdAt,desc" } });
  return normalizePage(data, normalizeAudit);
}
