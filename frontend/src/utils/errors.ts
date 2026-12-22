import axios from "axios";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function messageFromBody(data: unknown): string | null {
  if (typeof data === "string" && data.trim() && !data.trim().startsWith("<")) return data.trim();
  if (!isRecord(data)) return null;
  const errors = data.errors ?? data.fieldErrors ?? data.violations;
  if (Array.isArray(errors)) {
    const text = errors
      .map((item) => {
        if (typeof item === "string") return item;
        if (!isRecord(item)) return "";
        return String(item.defaultMessage ?? item.message ?? item.detail ?? "");
      })
      .filter(Boolean)
      .join(" ");
    if (text) return text;
  }
  if (isRecord(errors)) {
    const text = Object.values(errors)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .map((value) => String(value))
      .filter(Boolean)
      .join(" ");
    if (text) return text;
  }
  for (const key of ["message", "detail", "error", "title"]) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) {
      if (value.includes("Exception") || value.startsWith("org.") || value === "No message available") continue;
      return value.trim();
    }
  }
  return null;
}

export function getErrorMessage(error: unknown, fallback = "Não foi possível concluir a operação."): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") return "O servidor demorou a responder. Tente novamente.";
    if (!error.response) return "Sem ligação ao servidor. Verifique a ligação e tente novamente.";
    const parsed = messageFromBody(error.response.data);
    if (parsed) return parsed;
    if (error.response.status === 401) return "Sessão expirada ou credenciais inválidas.";
    if (error.response.status === 403) return "Não tem permissão para esta ação.";
    if (error.response.status === 404) return "Registo não encontrado.";
    if (error.response.status === 409) return "Este registo foi alterado por outro utilizador. Atualize e tente novamente.";
    if (error.response.status >= 500) return "O servidor encontrou um erro. Tente novamente.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}

export function isNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
