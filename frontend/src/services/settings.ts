import type { AppSettings, AuditLog, PageResult } from "@/types";
import { api } from "@/services/api";
import { normalizeAudit, normalizePage, normalizeSettings } from "@/services/normalize";

const PRINT_KEY = "crocante-print-settings";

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
    const parsed = JSON.parse(localStorage.getItem(PRINT_KEY) || "{}") as Partial<AppSettings>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writePrintPrefs(settings: AppSettings) {
  const prefs: Partial<AppSettings> = {};
  for (const field of PRINT_FIELDS) prefs[field] = settings[field] as never;
  localStorage.setItem(PRINT_KEY, JSON.stringify(prefs));
}

function withLocalPrefs(settings: AppSettings): AppSettings {
  return { ...settings, ...readPrintPrefs(), logoUrl: "/logo-mark.png" };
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
  writePrintPrefs(payload);
  const start = splitMonthDay(payload.seasonalPeriodStart, 12, 2);
  const end = splitMonthDay(payload.seasonalPeriodEnd, 12, 21);
  const { data } = await api.put("/settings", {
    businessName: payload.businessName,
    nif: payload.taxNumber,
    phone: payload.telephone,
    mobile: payload.mobile,
    slogan: payload.slogan,
    timezone: payload.timezone || "Europe/Lisbon",
    depositThreshold: payload.depositThreshold,
    depositPercentage: payload.depositPercentage,
    overdueMinutes: payload.overdueMinutes,
    address: payload.address || null,
    email: payload.email || null,
    logoUrl: payload.logoUrl,
    receiptFooter: payload.receiptFooter,
    orderPrefix: payload.orderNumberPrefix,
    defaultPrintFormat: payload.printFormat === "MM58" ? "MM58" : payload.printFormat === "MM80" ? "MM80" : "A4",
    showLogoOnReceipt: payload.showLogoOnReceipt,
    seasonalOrdersEnabled: payload.seasonalPeriodEnabled,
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
