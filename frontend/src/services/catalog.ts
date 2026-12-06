import type { Category, PageResult, PricingType, Product, ProductWrite } from "@/types";
import { api } from "@/services/api";
import { normalizePage, normalizeProduct } from "@/services/normalize";

export async function listCategories(): Promise<Category[]> {
  const { data } = await api.get<unknown>("/products/categories");
  const names = Array.isArray(data) ? data : [];
  return names.map((name, index) => ({ id: index + 1, name: String(name), active: true }));
}

export async function listProducts(params: {
  search?: string;
  category?: string;
  categoryId?: number | "";
  pricingType?: PricingType | "";
  active?: boolean | "";
  page?: number;
  size?: number;
}): Promise<PageResult<Product>> {
  const { data } = await api.get("/products", {
    params: {
      q: params.search || undefined,
      category: params.category || undefined,
      active: params.active === "" ? undefined : params.active,
      page: params.page ?? 0,
      size: params.size ?? 100,
    },
  });
  const page = normalizePage(data, normalizeProduct);
  if (!params.pricingType) return page;
  const items = page.items.filter((product) => product.pricingType === params.pricingType);
  return { ...page, items, total: items.length };
}

function productBody(payload: ProductWrite) {
  return {
    name: payload.name,
    category: payload.category.trim(),
    pricingType: payload.pricingType,
    unitPrice: payload.pricingType === "WEIGHT" ? null : payload.pricePerUnit,
    pricePerKg: payload.pricingType === "UNIT" ? null : payload.pricePerKg,
    hybridThreshold: payload.pricingType === "HYBRID" ? payload.hybridThreshold : null,
    active: payload.active,
  };
}

export async function createProduct(payload: ProductWrite): Promise<Product> {
  const { data } = await api.post("/products", productBody(payload));
  return normalizeProduct(data);
}

export async function updateProduct(id: number, payload: ProductWrite): Promise<Product> {
  const { data } = await api.put(`/products/${id}`, productBody(payload));
  return normalizeProduct(data);
}

export async function setProductActive(id: number, active: boolean): Promise<Product> {
  const { data } = await api.patch(`/products/${id}/active`, { active });
  return normalizeProduct(data);
}
