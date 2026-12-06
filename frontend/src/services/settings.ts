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

export async function updateSettings(payload: AppSettings): Promise<AppSettings> {
  writePrintPrefs(payload);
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
    address: payload.address,
  });
  return withLocalPrefs(normalizeSettings(data));
}

export async function listAuditLogs(page = 0, size = 30): Promise<PageResult<AuditLog>> {
  const { data } = await api.get("/audit", { params: { page, size, sort: "createdAt,desc" } });
  return normalizePage(data, normalizeAudit);
}
