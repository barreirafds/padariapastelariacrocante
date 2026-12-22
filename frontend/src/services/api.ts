import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

type ApiListener = (event: "online" | "offline" | "unauthorized") => void;

const listeners = new Set<ApiListener>();

export function onApiEvent(listener: ApiListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(event: "online" | "offline" | "unauthorized") {
  listeners.forEach((listener) => listener(event));
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const match = document.cookie.split("; ").find((row) => row.startsWith(prefix));
  if (!match) return null;
  return decodeURIComponent(match.slice(prefix.length));
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
  timeout: 20000,
  headers: {
    Accept: "application/json",
  },
});

let csrfPromise: Promise<void> | null = null;

export async function ensureCsrfCookie() {
  if (readCookie("XSRF-TOKEN")) return;
  if (!csrfPromise) {
    csrfPromise = api
      .get("/auth/csrf")
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        csrfPromise = null;
      });
  }
  await csrfPromise;
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toLowerCase();
  if (method !== "get" && method !== "head" && method !== "options") {
    await ensureCsrfCookie();
    const token = readCookie("XSRF-TOKEN");
    if (token) config.headers.set("X-XSRF-TOKEN", token);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    emit("online");
    return response;
  },
  (error: AxiosError) => {
    if (!error.response) emit("offline");
    else emit("online");
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.includes("/auth/login") && !url.includes("/auth/me") && !url.includes("/auth/csrf")) {
      emit("unauthorized");
    }
    return Promise.reject(error);
  },
);
