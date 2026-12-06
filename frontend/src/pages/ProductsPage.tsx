import { useCallback, useEffect, useState } from "react";
import type { Category, PricingType, Product, ProductWrite } from "@/types";
import { PricingType as PricingTypes } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePageTitle } from "@/hooks/usePageTitle";
import { createProduct, listCategories, listProducts, setProductActive, updateProduct } from "@/services/catalog";
import { getErrorMessage } from "@/utils/errors";
import { PRICING_TYPE_LABEL, formatProductPrice } from "@/utils/labels";

const EMPTY_FORM: ProductWrite = {
  name: "",
  description: "",
  category: "",
  categoryId: null,
  pricingType: "WEIGHT",
  pricePerKg: "",
  pricePerUnit: "",
  hybridThreshold: 5,
  active: true,
};

export function ProductsPage() {
  const { hasRole } = useAuth();
  const admin = hasRole("ADMIN");
  const toast = useToast();
  const confirm = useConfirm();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 300);
  const [category, setCategory] = useState("");
  const [pricingType, setPricingType] = useState<PricingType | "">("");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<ProductWrite>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  usePageTitle("Produtos");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listProducts({
        search: debounced,
        category,
        pricingType,
        active: active === "" ? "" : active === "true",
        size: 200,
      });
      setProducts(result.items);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [active, category, debounced, pricingType]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    listCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  function openCreate() {
    setForm(EMPTY_FORM);
    setCreating(true);
    setEditing(null);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setCreating(false);
    setForm({
      name: product.name,
      description: product.description,
      category: product.categoryName,
      categoryId: product.categoryId,
      pricingType: product.pricingType,
      pricePerKg: product.pricePerKg ?? "",
      pricePerUnit: product.pricePerUnit ?? "",
      hybridThreshold: product.hybridThreshold,
      active: product.active,
    });
  }

  async function save() {
    if (!form.name.trim() || !form.category.trim()) {
      toast.error("Indique o nome e a categoria do produto.");
      return;
    }
    setSaving(true);
    try {
      const payload: ProductWrite = {
        ...form,
        name: form.name.trim(),
        pricePerKg: form.pricingType === "UNIT" ? null : form.pricePerKg || null,
        pricePerUnit: form.pricingType === "WEIGHT" ? null : form.pricePerUnit || null,
        hybridThreshold: form.pricingType === "HYBRID" ? form.hybridThreshold ?? 5 : null,
      };
      if (editing) await updateProduct(editing.id, payload);
      else await createProduct(payload);
      toast.success(editing ? "Produto atualizado." : "Produto criado.");
      setEditing(null);
      setCreating(false);
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(product: Product) {
    const accepted = await confirm({
      title: product.active ? "Desativar produto" : "Ativar produto",
      message: product.active
        ? "O produto deixa de aparecer nas novas encomendas. As encomendas existentes mantêm o nome e o preço."
        : "O produto volta a ficar disponível para novas encomendas.",
      confirmLabel: product.active ? "Desativar" : "Ativar",
      danger: product.active,
    });
    if (!accepted) return;
    try {
      await setProductActive(product.id, !product.active);
      toast.success(product.active ? "Produto desativado." : "Produto ativado.");
      await load();
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    }
  }

  function showHistory() {
    toast.info("Cada encomenda guarda o preço da linha. Não existe um histórico de preços separado.");
  }

  return (
    <div>
      <PageHeader title="Produtos" description={admin ? "Catálogo, preços e histórico." : "Consulta do catálogo. A alteração de preços está reservada à administração."} actions={admin ? <Button onClick={openCreate}>Novo produto</Button> : undefined} />
      <div className="panel mb-4 grid gap-3 p-4 md:grid-cols-4">
        <Field label="Pesquisar"><TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome" /></Field>
        <Field label="Categoria">
          <SelectInput value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Todas</option>
            {categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
          </SelectInput>
        </Field>
        <Field label="Tipo de preço">
          <SelectInput value={pricingType} onChange={(event) => setPricingType(event.target.value as PricingType | "")}>
            <option value="">Todos</option>
            {Object.values(PricingTypes).map((type) => <option key={type} value={type}>{PRICING_TYPE_LABEL[type]}</option>)}
          </SelectInput>
        </Field>
        <Field label="Estado">
          <SelectInput value={active} onChange={(event) => setActive(event.target.value as "" | "true" | "false")}>
            <option value="">Todos</option>
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
          </SelectInput>
        </Field>
      </div>
      {error && <p className="mb-4 rounded-xl bg-status-red-50 px-4 py-3 text-sm text-status-red">{error}</p>}
      {loading ? <TableSkeleton /> : products.length === 0 ? <div className="panel"><EmptyState title="Sem produtos" message="Nenhum produto corresponde aos filtros." /></div> : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Tipo</th>
                <th>Preço</th>
                <th>Estado</th>
                {admin && <th>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <p className="font-semibold">{product.name}</p>
                    {product.description && <p className="text-xs text-muted">{product.description}</p>}
                  </td>
                  <td>{product.categoryName || "-"}</td>
                  <td>{PRICING_TYPE_LABEL[product.pricingType]}</td>
                  <td className="font-semibold">{formatProductPrice(product)}</td>
                  <td>{product.active ? "Ativo" : "Inativo"}</td>
                  {admin && (
                    <td>
                      <div className="flex flex-wrap gap-2">
                        <Button size="md" variant="secondary" onClick={() => openEdit(product)}>Editar</Button>
                        <Button size="md" variant="secondary" onClick={showHistory}>Preços</Button>
                        <Button size="md" variant={product.active ? "ghost" : "primary"} onClick={() => void toggle(product)}>{product.active ? "Desativar" : "Ativar"}</Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(creating || editing) && (
        <Modal title={editing ? "Editar produto" : "Novo produto"} onClose={() => { setCreating(false); setEditing(null); }} wide>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome"><TextInput value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Categoria">
              <TextInput list="categorias-produto" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
              <datalist id="categorias-produto">
                {categories.map((item) => <option key={item.name} value={item.name} />)}
              </datalist>
            </Field>
            <Field label="Tipo de preço">
              <SelectInput value={form.pricingType} onChange={(event) => setForm({ ...form, pricingType: event.target.value as PricingType })}>
                {Object.values(PricingTypes).map((type) => <option key={type} value={type}>{PRICING_TYPE_LABEL[type]}</option>)}
              </SelectInput>
            </Field>
            {form.pricingType !== "UNIT" && <Field label="Preço por kg"><TextInput inputMode="decimal" value={form.pricePerKg ?? ""} onChange={(event) => setForm({ ...form, pricePerKg: event.target.value })} /></Field>}
            {form.pricingType !== "WEIGHT" && <Field label="Preço por unidade"><TextInput inputMode="decimal" value={form.pricePerUnit ?? ""} onChange={(event) => setForm({ ...form, pricePerUnit: event.target.value })} /></Field>}
            {form.pricingType === "HYBRID" && <Field label="Limiar de unidades" hint="A partir desta quantidade, o preço passa a ser por quilograma."><TextInput inputMode="numeric" value={form.hybridThreshold ?? 5} onChange={(event) => setForm({ ...form, hybridThreshold: Number(event.target.value) })} /></Field>}
            <div className="sm:col-span-2">
              <Field label="Notas internas" hint="Estas notas ficam só neste ecrã. O catálogo guarda nome, categoria e preço."><TextArea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setCreating(false); setEditing(null); }}>Cancelar</Button>
            <Button loading={saving} onClick={() => void save()}>Guardar</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
