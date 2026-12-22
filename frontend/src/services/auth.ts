import axios from "axios";
import type { User } from "@/types";
import { api, ensureCsrfCookie } from "@/services/api";
import { normalizeUser } from "@/services/normalize";
import { isNetworkError } from "@/utils/errors";

export async function login(username: string, password: string): Promise<User> {
  await ensureCsrfCookie();
  const { data } = await api.post("/auth/login", { username, password });
  if (data && typeof data === "object" && "id" in data) return normalizeUser(data);
  const me = await currentUser();
  if (!me) throw new Error("Não foi possível confirmar a sessão.");
  return me;
}

export async function logout(): Promise<void> {
  await ensureCsrfCookie();
  await api.post("/auth/logout");
}

export async function currentUser(): Promise<User | null> {
  try {
    const { data } = await api.get("/auth/me");
    return normalizeUser(data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null;
    if (isNetworkError(error) || (axios.isAxiosError(error) && (error.response?.status ?? 0) >= 502)) {
      throw error;
    }
    return null;
  }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.post("/auth/password", { currentPassword, newPassword });
}
