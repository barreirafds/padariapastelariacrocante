import type { PageResult, Role, User, UserWrite } from "@/types";
import { api } from "@/services/api";
import { normalizePage, normalizeUser } from "@/services/normalize";

function wireRole(role: Role): "ADMINISTRATOR" | "EMPLOYEE" {
  return role === "ADMIN" ? "ADMINISTRATOR" : "EMPLOYEE";
}

export async function listUsers(params: { search?: string; page?: number; size?: number }): Promise<PageResult<User>> {
  const { data } = await api.get("/users", { params: { page: params.page ?? 0, size: params.size ?? 200 } });
  const page = normalizePage(data, normalizeUser);
  const needle = params.search?.trim().toLocaleLowerCase("pt-PT");
  if (!needle) return page;
  const items = page.items.filter((user) =>
    user.name.toLocaleLowerCase("pt-PT").includes(needle)
    || user.username.toLocaleLowerCase("pt-PT").includes(needle)
    || user.email.toLocaleLowerCase("pt-PT").includes(needle),
  );
  return { ...page, items, total: items.length };
}

export async function createUser(payload: UserWrite): Promise<User> {
  const { data } = await api.post("/users", {
    username: payload.username,
    password: payload.password,
    name: payload.name,
    email: payload.email,
    role: wireRole(payload.role),
  });
  let user = normalizeUser(data);
  if (!payload.active) user = await setUserActive(user.id, false);
  return user;
}

export async function updateUser(id: number, payload: UserWrite): Promise<User> {
  const { data } = await api.put(`/users/${id}`, {
    name: payload.name,
    email: payload.email,
    role: wireRole(payload.role),
  });
  let user = normalizeUser(data);
  if (payload.password) {
    await api.post(`/users/${id}/password`, { newPassword: payload.password });
  }
  if (payload.active !== user.active) user = await setUserActive(id, payload.active);
  return user;
}

export async function setUserActive(id: number, active: boolean): Promise<User> {
  const { data } = await api.post(`/users/${id}/${active ? "activate" : "deactivate"}`);
  return normalizeUser(data);
}
