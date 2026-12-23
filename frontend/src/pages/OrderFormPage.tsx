import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Minus, Plus, Search, Trash2 } from "lucide-react";
import type { Customer, Product } from "@/types";
import { useSettings } from "@/contexts/SettingsContext";
import { useToast } from "@/contexts/ToastContext";
import { usePrint } from "@/contexts/PrintContext";
import { lineByKey, lineMode, previewOrder, type DraftItem } from "@/features/orders/pricing";
import { Button } from "@/components/ui/Button";
import { Field, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listProducts } from "@/services/catalog";
import { lookupCustomers } from "@/services/customers";
import { createOrder, getOrder, listOrders, registerPayment, updateOrder, type ApiOrderItem } from "@/services/orders";
import { notesWithPaperNumber, notesWithoutPaperNumber, paperNumberFromNotes } from "@/utils/paperNumber";
import { formatLongDate, isWithinSeason, lisbonToday, splitDateTime } from "@/utils/dates";
import { getErrorMessage } from "@/utils/errors";
import { formatProductPrice } from "@/utils/labels";
import { formatCurrency, toCents } from "@/utils/money";
import { formatPhone, normalizePhone } from "@/utils/phone";
import { PaymentMethod as PaymentMethodValue, type PaymentMethod } from "@/types";
import { PAYMENT_METHOD_LABEL } from "@/utils/labels";

const WEIGHTS = ["0.250", "0.500", "0.750", "1.000", "1.250", "1.500"];
const STEPS = ["Cliente", "Recolha", "Produtos", "Resumo"];

function blankDraft(product: Product): DraftItem {
  return {
    key: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    categoryName: product.categoryName,
    pricingType: product.pricingType,
    pricePerKg: product.pricePerKg,
    pricePerUnit: product.pricePerUnit,
    hybridThreshold: product.hybridThreshold,
    quantity: 1,
    estimatedWeight: "",
    finalWeight: "",
    notes: "",
    useIndividualWeights: false,
    individualWeights: [""],
  };
}

export function OrderFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const print = usePrint();
  const { settings } = useSettings();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(editing);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [paperNumber, setPaperNumber] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [matches, setMatches] = useState<Customer[]>([]);
  const [date, setDate] = useState(lisbonToday());
  const [time, setTime] = useState("15:00");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethodValue.CASH);
  const [paymentNotes, setPaymentNotes] = useState("");
  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  usePageTitle(editing ? "Editar encomenda" : "Nova encomenda");
  const debouncedPhone = useDebouncedValue(normalizePhone(phone), 350);

  const [productsReloadKey, setProductsReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;

    async function loadProducts() {
      setProductsLoading(true);
      setProductsError(null);
      try {
        // Render free tier can cold-start; retry a couple of times before giving up.
        for (;;) {
          attempt += 1;
          try {
            const result = await listProducts({ active: true, size: 300 });
            if (cancelled) return;
            setProducts(result.items);
            setProductsError(null);
            if (result.items.length === 0) {
              setProductsError("Não foram encontrados produtos ativos.");
            }
            break;
          } catch (error) {
            if (cancelled) return;
            if (attempt >= 3) {
              setProducts([]);
              setProductsError(getErrorMessage(error) || "Não foi possível carregar os produtos.");
              toast.error("Não foi possível carregar os produtos. Tente novamente.");
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          }
        }
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }

    void loadProducts();
    return () => {
      cancelled = true;
    };
    // toast identity is stable enough for this mount-only load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productsReloadKey]);

  useEffect(() => {
    if (!products.length) return;
    setItems((current) => {
      let changed = false;
      const next = current.map((item) => {
        const product = products.find((entry) => entry.id === item.productId);
        if (!product || product.hybridThreshold == null || product.hybridThreshold === item.hybridThreshold) return item;
        changed = true;
        return { ...item, hybridThreshold: product.hybridThreshold };
      });
      return changed ? next : current;
    });
  }, [products]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getOrder(Number(id))
      .then((order) => {
        if (!active) return;
        const pickup = splitDateTime(order.pickupDateTime);
        setCustomerId(order.customerId);
        setPaperNumber(order.paperNumber || paperNumberFromNotes(order.notes));
        setName(order.customerName);
        setPhone(order.customerPhone || "");
        setEmail(order.customerEmail);
        setDate(pickup.date || lisbonToday());
        setTime(pickup.time || "15:00");
        setNotes(notesWithoutPaperNumber(order.notes));
        setVersion(order.version);
        setItems(order.items.map((item) => ({
          key: crypto.randomUUID(),
          serverItemId: item.id,
          productId: item.productId,
          productName: item.productName,
          categoryName: item.categoryName,
          pricingType: item.pricingType,
          pricePerKg: item.pricePerKg,
          pricePerUnit: item.pricePerUnit,
          hybridThreshold: item.hybridThreshold,
          quantity: item.quantity || 1,
          estimatedWeight: item.estimatedWeight ?? "",
          finalWeight: item.finalWeight ?? "",
          notes: item.notes,
          useIndividualWeights: false,
          individualWeights: [""],
        })));
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // Load once per order id. Toast identity must not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (debouncedPhone.length < 6) {
      setMatches([]);
      return;
    }
    let active = true;
    lookupCustomers(debouncedPhone)
      .then((found) => {
        if (active) setMatches(found);
      })
      .catch(() => {
        if (active) setMatches([]);
      });
    return () => {
      active = false;
    };
  }, [debouncedPhone]);

  const preview = useMemo(
    () => previewOrder(items, settings.depositThreshold, settings.depositPercentage),
    [items, settings.depositPercentage, settings.depositThreshold],
  );
  const categories = ["Todas", ...Array.from(new Set(products.map((product) => product.categoryName).filter(Boolean)))];
  const visibleProducts = products.filter((product) => {
    const matchesQuery = product.name.toLocaleLowerCase("pt-PT").includes(query.trim().toLocaleLowerCase("pt-PT"));
    const matchesCategory = category === "Todas" || product.categoryName === category;
    return matchesQuery && matchesCategory;
  });
  const seasonWarning = settings.seasonalPeriodEnabled && !isWithinSeason(date, settings.seasonalPeriodStart, settings.seasonalPeriodEnd);

  function validate(target = step): Record<string, string> {
    const next: Record<string, string> = {};
    if (target >= 0 && paperNumber.trim() && !/^\d{1,10}$/.test(paperNumber.trim())) {
      next.paperNumber = "O n.º do papel deve ter apenas algarismos.";
    }
    if (target >= 0 && !name.trim()) next.name = "Indique o nome do cliente.";
    const phoneDigits = normalizePhone(phone);
    if (target >= 0 && phoneDigits.length > 0 && phoneDigits.length < 9) next.phone = "Indique um número de telefone válido.";
    if (target >= 1 && !date) next.date = "Indique a data de recolha.";
    if (target >= 1 && !time) next.time = "Indique a hora de recolha.";
    if (target >= 2 && items.length === 0) next.items = "Adicione pelo menos um produto.";
    items.forEach((item) => {
      if (item.quantity <= 0) next[item.key] = "A quantidade tem de ser superior a zero.";
      const priced = lineByKey(preview, item.key);
      if (priced?.weightMissing) next[item.key] = item.pricingType === "HYBRID"
        ? "Para esta quantidade, indique o peso total."
        : "Indique um peso válido.";
    });
    return next;
  }

  function goNext() {
    const next = validate(step);
    setErrors(next);
    if (next.paperNumber || next.name || next.phone) {
      setStep(0);
      return;
    }
    if (next.date || next.time) {
      setStep(1);
      return;
    }
    if (Object.keys(next).length) return;
    setStep((current) => Math.min(current + 1, 3));
  }

  function addProduct(product: Product) {
    setItems((current) => {
      const index = current.findIndex((item) => item.productId === product.id && !item.notes.trim() && !item.serverItemId);
      if (index >= 0) {
        const copy = [...current];
        copy[index] = { ...copy[index], quantity: copy[index].quantity + 1 };
        return copy;
      }
      return [...current, blankDraft(product)];
    });
  }

  function updateItem(key: string, patch: Partial<DraftItem>) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  }

  async function save(andPrint: boolean) {
    if (lock.current) return;
    const next = validate(3);
    setErrors(next);
    if (Object.keys(next).length) {
      if (next.paperNumber || next.name || next.phone) setStep(0);
      else if (next.date || next.time) setStep(1);
      else setStep(2);
      return;
    }
    lock.current = true;
    setSaving(true);
    const paper = paperNumber.trim();
    if (paper) {
      try {
        const found = await listOrders({ q: paper, size: 20 });
        const duplicate = found.items.find((order) => order.paperNumber === paper && String(order.id) !== String(id ?? ""));
        if (duplicate) {
          setErrors({ paperNumber: `O n.º de papel ${paper} já está na encomenda ${duplicate.orderNumber || duplicate.id}.` });
          setStep(0);
          lock.current = false;
          setSaving(false);
          return;
        }
      } catch (error) {
        toast.error(getErrorMessage(error));
        lock.current = false;
        setSaving(false);
        return;
      }
    }
    try {
      const payload = {
        customerId,
        customerName: name.trim(),
        customerPhone: normalizePhone(phone) || "",
        pickupAt: `${date}T${time.slice(0, 5)}:00`,
        notes: notesWithPaperNumber(paper, notes),
        version: editing ? version : undefined,
        items: items.map((item) => toApiItem(item, items)),
      };
      const saved = editing && id ? await updateOrder(Number(id), payload) : await createOrder(payload);
      if (!editing && toCents(paymentAmount) > 0) {
        try {
          await registerPayment(saved.id, {
            amount: paymentAmount.replace(",", "."),
            method: paymentMethod,
            notes: paymentNotes.trim() || null,
            version: saved.version,
          });
        } catch (error) {
          toast.error(`A encomenda foi guardada, mas o pagamento falhou. ${getErrorMessage(error)}`);
        }
      }
      toast.success(editing ? "Encomenda atualizada." : "Encomenda guardada.");
      if (andPrint) print.openReceipt(saved);
      navigate(`/encomendas/${saved.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;

  const stepNav = (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="secondary" disabled={step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))}>
        Anterior
      </Button>
      <div className="flex flex-col gap-2 sm:flex-row">
        {step < 3 && <Button onClick={goNext}>Seguinte</Button>}
        {step === 3 && (
          <>
            <Button variant="secondary" onClick={() => navigate("/encomendas")}>Cancelar</Button>
            <Button loading={saving} onClick={() => void save(false)}>Guardar Encomenda</Button>
            <Button variant="gold" loading={saving} onClick={() => void save(true)}>Guardar e Imprimir</Button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader title={editing ? "Editar encomenda" : "Nova encomenda"} description="Registo rápido para o balcão." actions={<Link to="/encomendas" className="text-sm font-semibold text-bordeaux">Voltar à lista</Link>} />
      <ol className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button type="button" className={step === index ? "chip chip-active w-full" : "chip w-full"} onClick={() => setStep(index)}>
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      {/* Always visible under the stepper — no need to scroll the product list. */}
      <div className="mb-5 rounded-2xl border border-line bg-white px-3 py-3 shadow-sm">
        {stepNav}
      </div>

      {step === 0 && (
        <section className="panel space-y-4 p-4 sm:p-6">
          <Field label="Nº do papel" error={errors.paperNumber} hint="Número escrito na nota de papel. Pode ficar vazio.">
            <TextInput
              inputMode="numeric"
              value={paperNumber}
              onChange={(event) => setPaperNumber(event.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="Ex.: 3090"
            />
          </Field>
          <Field label="Nome do Cliente" error={errors.name}>
            <TextInput value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </Field>
          <Field label="Número de Telefone (opcional)" error={errors.phone} hint="Pode ficar vazio. Ao escrever, procuramos clientes já registados.">
            <TextInput inputMode="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setCustomerId(null); }} autoComplete="tel" />
          </Field>
          <Field label="E-mail (opcional)">
            <TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
          </Field>
          {matches.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Clientes encontrados</p>
              {matches.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-line bg-cream px-3 py-3 text-left"
                  onClick={() => {
                    setCustomerId(customer.id);
                    setName(customer.name);
                    setPhone(customer.phone ? formatPhone(customer.phone) : "");
                    setEmail(customer.email);
                  }}
                >
                  <span>
                    <span className="block font-semibold">{customer.name}</span>
                    <span className="text-sm text-muted">{formatPhone(customer.phone)} · {customer.orderCount} encomendas</span>
                  </span>
                  <span className="text-sm font-semibold text-bordeaux">{customerId === customer.id ? "Selecionado" : "Usar"}</span>
                </button>
              ))}
            </div>
          )}
          {debouncedPhone.length >= 6 && matches.length === 0 && <p className="text-sm text-muted">Novo cliente - será criado ao guardar a encomenda.</p>}
        </section>
      )}

      {step === 1 && (
        <section className="panel space-y-4 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data de Recolha" error={errors.date}>
              <TextInput type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Hora de Recolha" error={errors.time}>
              <TextInput type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            </Field>
          </div>
          <div className="rounded-2xl bg-ink px-5 py-6 text-white">
            <p className="text-xs uppercase tracking-[0.16em] text-gold">Recolha</p>
            <p className="mt-2 font-display text-3xl">{date ? formatLongDate(date) : "Data por definir"}</p>
            <p className="text-2xl font-semibold">{time || "--:--"}</p>
          </div>
          {seasonWarning && <p className="rounded-xl bg-gold-50 px-3 py-2 text-sm text-ink">A data de recolha está fora do período de encomendas sazonais configurado.</p>}
        </section>
      )}

      {step === 2 && (
        <section className="grid min-w-0 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="panel flex min-w-0 max-h-[min(60vh,560px)] flex-col overflow-hidden p-4">
            <label className="mb-3 flex min-h-12 shrink-0 items-center gap-3 rounded-[10px] border border-line bg-white px-3 focus-within:border-bordeaux focus-within:shadow-[0_0_0_3px_rgba(130,28,36,0.12)]">
              <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              <input
                className="min-h-11 w-full min-w-0 border-0 bg-transparent text-ink outline-none placeholder:text-muted"
                placeholder="Pesquisar produto"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Pesquisar produto"
              />
            </label>
            <div className="mb-3 flex min-w-0 shrink-0 flex-wrap gap-2">
              {categories.map((item) => (
                <button key={item} type="button" className={category === item ? "chip chip-active" : "chip"} onClick={() => setCategory(item)}>{item}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
              <div className="grid gap-2 sm:grid-cols-2">
                {visibleProducts.map((product) => (
                  <button key={product.id} type="button" className="rounded-xl border border-line bg-white px-3 py-3 text-left hover:border-bordeaux" onClick={() => addProduct(product)}>
                    <span className="block font-semibold">{product.name}</span>
                    <span className="text-sm text-muted">{product.categoryName} - {formatProductPrice(product)}</span>
                  </button>
                ))}
              </div>
              {productsLoading && (
                <p className="py-8 text-center text-sm text-muted">A carregar produtos...</p>
              )}
              {!productsLoading && productsError && (
                <div className="space-y-3 py-6 text-center">
                  <p className="text-sm text-status-red">{productsError}</p>
                  <Button type="button" variant="secondary" onClick={() => setProductsReloadKey((key) => key + 1)}>
                    Tentar novamente
                  </Button>
                </div>
              )}
              {!productsLoading && !productsError && visibleProducts.length === 0 && (
                <p className="py-8 text-center text-sm text-muted">Nenhum produto encontrado.</p>
              )}
            </div>
          </div>
          <div className="max-h-[min(60vh,560px)] min-w-0 space-y-3 overflow-y-auto overscroll-contain xl:pr-1">
            {errors.items && <p className="text-sm text-status-red">{errors.items}</p>}
            {items.length === 0 && <div className="panel p-6 text-sm text-muted">Os produtos da encomenda aparecem aqui.</div>}
            {items.map((item) => {
              const priced = lineByKey(preview, item.key);
              const mode = lineMode(item, items);
              return (
                <article key={item.key} className={`panel p-4 ${item.pricingType === "HYBRID" ? "border-gold" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{item.productName}</h3>
                      <p className="text-sm text-muted">{formatProductPrice({ pricingType: item.pricingType, pricePerKg: item.pricePerKg, pricePerUnit: item.pricePerUnit })}</p>
                    </div>
                    <button type="button" className="rounded-lg p-2 text-status-red" onClick={() => setItems((current) => current.filter((line) => line.key !== item.key))} aria-label="Remover produto">
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                  {item.pricingType === "HYBRID" && (
                    <div className="mt-3 rounded-xl bg-gold-50 px-3 py-3 text-sm">
                      <p className="font-semibold">Sonhos - preço variável</p>
                      <p className="mt-1">Até { (item.hybridThreshold ?? 5) - 1 } unidades: {formatCurrency(item.pricePerUnit)} por unidade. A partir de {item.hybridThreshold ?? 5} unidades no total da encomenda: {formatCurrency(item.pricePerKg)} por quilograma.</p>
                      <p className="mt-1 font-semibold">{mode === "WEIGHT" ? "Preço por peso ativo." : "Preço por unidade ativo."}</p>
                    </div>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-line" onClick={() => updateItem(item.key, resizeQuantity(item, Math.max(1, item.quantity - 1)))} aria-label="Diminuir quantidade"><Minus className="h-4 w-4" /></button>
                    <input className="field-input w-20 text-center" inputMode="numeric" value={item.quantity} onChange={(event) => updateItem(item.key, resizeQuantity(item, Math.max(0, Number(event.target.value) || 0)))} aria-label="Quantidade" />
                    <button type="button" className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-line" onClick={() => updateItem(item.key, resizeQuantity(item, item.quantity + 1))} aria-label="Aumentar quantidade"><Plus className="h-4 w-4" /></button>
                    <span className="text-sm text-muted">un.</span>
                  </div>
                  {priced?.needsWeight && (
                    <div className="mt-3">
                      <Field label="Peso total (kg)" error={errors[item.key]}>
                        <TextInput inputMode="decimal" value={item.useIndividualWeights ? itemWeight(item) : item.estimatedWeight} readOnly={item.useIndividualWeights} onChange={(event) => updateItem(item.key, { estimatedWeight: event.target.value })} />
                      </Field>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {WEIGHTS.map((weight) => (
                          <button key={weight} type="button" className="chip" onClick={() => updateItem(item.key, { estimatedWeight: weight, useIndividualWeights: false })}>{weight.replace(".", ",")} kg</button>
                        ))}
                      </div>
                      <label className="mt-3 flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={item.useIndividualWeights} onChange={(event) => updateItem(item.key, { useIndividualWeights: event.target.checked, individualWeights: Array.from({ length: item.quantity }, (_, index) => item.individualWeights[index] ?? "") })} />
                        Pesos individuais
                      </label>
                      {item.useIndividualWeights && (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {Array.from({ length: item.quantity }, (_, index) => (
                            <TextInput key={index} inputMode="decimal" placeholder={`Item ${index + 1} (kg)`} value={item.individualWeights[index] ?? ""} onChange={(event) => {
                              const individualWeights = [...item.individualWeights];
                              individualWeights[index] = event.target.value;
                              updateItem(item.key, { individualWeights });
                            }} />
                          ))}
                        </div>
                      )}
                      <p className="mt-2 text-xs text-muted">O peso indicado é o total combinado. Não volta a ser multiplicado pela quantidade.</p>
                    </div>
                  )}
                  {editing && priced?.needsWeight && (
                    <div className="mt-3">
                      <Field label="Peso final confirmado (kg)">
                        <TextInput inputMode="decimal" value={item.finalWeight} onChange={(event) => updateItem(item.key, { finalWeight: event.target.value })} />
                      </Field>
                    </div>
                  )}
                  <div className="mt-3">
                    <Field label="Notas do produto">
                      <TextInput value={item.notes} onChange={(event) => updateItem(item.key, { notes: event.target.value })} />
                    </Field>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span>{priced?.priceLabel}</span>
                    <span className="font-semibold">{formatCurrency(priced?.estimatedSubtotal)}{priced?.finalSubtotal ? ` · final ${formatCurrency(priced.finalSubtotal)}` : ""}</span>
                  </div>
                  <button type="button" className="mt-2 text-sm font-semibold text-bordeaux" onClick={() => setItems((current) => [...current, { ...item, key: crypto.randomUUID(), serverItemId: undefined, quantity: 1, notes: "", individualWeights: [""] }])}>
                    Nova linha deste produto
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="panel space-y-4 p-4 sm:p-6">
          <div className="rounded-2xl bg-cream px-4 py-4">
            <p className="text-sm text-muted">{paperNumber.trim() ? `Nº papel ${paperNumber.trim()} · ` : ""}{name}{normalizePhone(phone) ? ` · ${formatPhone(phone)}` : ""}</p>
            <p className="text-2xl font-semibold">{date ? formatLongDate(date) : ""} · {time}</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Summary label="Total de Produtos" value={String(preview.productCount)} />
            <Summary label="Total Estimado" value={formatCurrency(preview.estimatedTotal)} />
            <Summary label="Total Final" value={preview.finalTotal ? formatCurrency(preview.finalTotal) : "Ainda estimado"} />
            <Summary label="Caução Obrigatória" value={formatCurrency(preview.requiredDeposit)} />
            <Summary label="Valor Pago" value={editing ? "Consulte a encomenda" : formatCurrency(paymentAmount || "0")} />
            <Summary label="Valor em Falta" value={formatCurrency(Math.max(toCents(preview.displayTotal) - toCents(paymentAmount), 0) / 100)} />
          </dl>
          {!editing && toCents(preview.requiredDeposit) > toCents(paymentAmount) && <p className="rounded-xl bg-status-red-50 px-3 py-2 text-sm font-semibold text-status-red">A caução obrigatória ainda não está coberta.</p>}
          {preview.totalIsEstimated && <p className="text-sm text-muted">O total mantém-se estimado até o peso final ser confirmado.</p>}
          <Field label="Observações">
            <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
          {!editing && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Pagamento inicial (opcional)">
                <TextInput inputMode="decimal" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="0,00" />
              </Field>
              <Field label="Método">
                <select className="field-input" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
                  {Object.values(PaymentMethodValue).map((method) => <option key={method} value={method}>{PAYMENT_METHOD_LABEL[method]}</option>)}
                </select>
              </Field>
              <Field label="Nota do pagamento">
                <TextInput value={paymentNotes} onChange={(event) => setPaymentNotes(event.target.value)} />
              </Field>
            </div>
          )}
        </section>
      )}

    </div>
  );
}

function decimalWeight(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.trim().replace(",", ".");
  if (!normalized || Number(normalized) <= 0) return null;
  return normalized;
}

function toApiItem(item: DraftItem, all: DraftItem[]): ApiOrderItem {
  const mode = lineMode(item, all);
  const weight = mode === "WEIGHT" ? decimalWeight(item.finalWeight || itemWeight(item)) : null;
  const baseNotes = item.notes.trim();
  if (item.pricingType === "WEIGHT") {
    return {
      productId: item.productId,
      quantity: item.quantity > 0 ? item.quantity : null,
      weightKg: weight,
      notes: baseNotes || null,
    };
  }
  if (item.pricingType === "HYBRID" && mode === "WEIGHT") {
    const threshold = item.hybridThreshold ?? 5;
    return {
      productId: item.productId,
      quantity: item.quantity >= threshold ? item.quantity : item.quantity,
      weightKg: weight,
      notes: baseNotes || null,
    };
  }
  return { productId: item.productId, quantity: item.quantity, weightKg: null, notes: baseNotes || null };
}

function resizeQuantity(item: DraftItem, quantity: number): Partial<DraftItem> {
  const individualWeights = Array.from({ length: Math.max(quantity, 0) }, (_, index) => item.individualWeights[index] ?? "");
  return { quantity, individualWeights };
}

function itemWeight(item: DraftItem): string {
  if (!item.useIndividualWeights) return item.estimatedWeight;
  const total = item.individualWeights.reduce((sum, weight) => sum + Number(weight.replace(",", ".") || 0), 0);
  return total ? total.toFixed(3) : "";
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line px-3 py-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">{value}</dd>
    </div>
  );
}
