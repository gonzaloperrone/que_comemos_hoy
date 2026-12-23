"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getCatalogAssociations, saveCatalogAssociation, transitionPrice } from "@/app/admin/actions";
import { useToast } from "@/components/ui/ToastProvider";

type PriceRow = { id: string; restaurant_dish_id?: string; market_product_id?: string; amount: number; currency: string; observed_at: string; status: string; source_label?: string | null; sale_quantity?: number | null; sale_unit?: string | null; unit?: string | null };
type RelatedCatalogEntry = { name: string; slug: string };
type RelationRow = { id: string; description?: string | null; availability?: boolean | null; is_available?: boolean | null; dishes?: RelatedCatalogEntry[] | null; products?: RelatedCatalogEntry[] | null };
type UnitRow = { code: string; display_name: string; is_active: boolean };
const inputClass = "min-h-10 w-full border border-border bg-surface px-3 text-sm text-ink";

export function CatalogCommercialManager({ kind, parentId }: { kind: "restaurant" | "market"; parentId: string }) {
  const [relations, setRelations] = useState<RelationRow[]>([]); const [prices, setPrices] = useState<PriceRow[]>([]); const [units, setUnits] = useState<UnitRow[]>([]);
  const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [available, setAvailable] = useState(true); const [amount, setAmount] = useState(""); const [currency, setCurrency] = useState("UYU"); const [observedAt, setObservedAt] = useState(new Date().toISOString().slice(0, 10)); const [unit, setUnit] = useState(""); const [saleQuantity, setSaleQuantity] = useState("1"); const [sourceLabel, setSourceLabel] = useState(""); const [sourceUrl, setSourceUrl] = useState(""); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const applyResult = useCallback((result: Awaited<ReturnType<typeof getCatalogAssociations>>) => {
    if (!result.ok) { showToast(result.error, "error"); return; }
    setRelations(result.relations as RelationRow[]);
    setPrices(result.prices as PriceRow[]);
    setUnits((result.units ?? []) as UnitRow[]);
  }, [showToast]);
  const load = useCallback(async () => {
    setLoading(true);
    const result = await getCatalogAssociations(kind, parentId);
    setLoading(false);
    applyResult(result);
  }, [applyResult, kind, parentId]);
  useEffect(() => {
    let active = true;
    void getCatalogAssociations(kind, parentId).then((result) => {
      if (!active) return;
      setLoading(false);
      applyResult(result);
    });
    return () => { active = false; };
  }, [applyResult, kind, parentId]);
  async function submit(event: FormEvent) { event.preventDefault(); if (busy) return; setBusy(true); const result = await saveCatalogAssociation({ kind, parentId, name, description, available, amount: amount ? Number(amount) : null, currency, observedAt, unit, saleQuantity: kind === "market" ? Number(saleQuantity) : null, sourceLabel, sourceUrl }); setBusy(false); if (!result.ok) { showToast(result.error ?? "No se pudo guardar.", "error"); return; } showToast(result.warning ?? "Contenido asociado correctamente.", result.warning ? "info" : "success"); setName(""); setDescription(""); setAmount(""); setSourceLabel(""); setSourceUrl(""); await load(); }
  async function changePrice(price: PriceRow, next: "published" | "withdrawn") { if (next === "withdrawn" && !window.confirm("¿Retirar este precio del catálogo? El historial se conservará.")) return; setBusy(true); const result = await transitionPrice(kind, price.id, next); setBusy(false); if (!result.ok) showToast(result.error ?? "No se pudo actualizar el precio.", "error"); else { showToast(next === "published" ? "Precio publicado." : "Precio retirado.", "success"); await load(); } }
  return <section className="space-y-4 border-t border-border pt-5"><div><h3 className="text-sm font-semibold text-ink">{kind === "restaurant" ? "Menú y platos" : "Productos del mercado"}</h3><p className="mt-1 text-xs text-ink/55">Los precios se registran como borradores y conservan su historial.</p></div>
    <form className="grid gap-2 border border-border bg-muted/30 p-3 sm:grid-cols-2" onSubmit={submit}><label className="block text-xs font-medium text-ink sm:col-span-2">{kind === "restaurant" ? "Nombre del plato" : "Nombre del producto"}<input className={`${inputClass} mt-1`} onChange={(event) => setName(event.target.value)} required value={name}/></label><label className="block text-xs font-medium text-ink sm:col-span-2">Descripción<input className={`${inputClass} mt-1`} onChange={(event) => setDescription(event.target.value)} value={description}/></label><label className="flex items-center gap-2 text-xs text-ink/70 sm:col-span-2"><input checked={available} onChange={(event) => setAvailable(event.target.checked)} type="checkbox"/>Disponible</label><div className="grid gap-2 sm:col-span-2 sm:grid-cols-3"><label className="block text-xs text-ink/65">Precio (opcional)<input className={`${inputClass} mt-1`} min="0" onChange={(event) => setAmount(event.target.value)} step="0.01" type="number" value={amount}/></label><label className="block text-xs text-ink/65">Moneda<select className={`${inputClass} mt-1`} onChange={(event) => setCurrency(event.target.value)} value={currency}><option value="UYU">UYU</option><option value="USD">USD</option><option value="ARS">ARS</option></select></label><label className="block text-xs text-ink/65">Fecha de observación<input className={`${inputClass} mt-1`} onChange={(event) => setObservedAt(event.target.value)} type="date" value={observedAt}/></label></div>
      {kind === "market" && <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2"><label className="block text-xs text-ink/65">Cantidad de venta<input className={`${inputClass} mt-1`} min="0.001" onChange={(event) => setSaleQuantity(event.target.value)} step="0.001" type="number" value={saleQuantity}/></label><label className="block text-xs text-ink/65">Unidad de venta<select className={`${inputClass} mt-1`} onChange={(event) => setUnit(event.target.value)} value={unit}><option value="">Seleccionar unidad</option>{units.map((item) => <option key={item.code} value={item.code}>{item.display_name}</option>)}</select>{!units.length && <span className="mt-1 block text-terracotta">Primero configurá las unidades en Categorías y catálogos.</span>}</label></div>}
      {amount && <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2"><label className="block text-xs text-ink/65">Fuente / etiqueta<input className={`${inputClass} mt-1`} onChange={(event) => setSourceLabel(event.target.value)} value={sourceLabel}/></label><label className="block text-xs text-ink/65">URL de fuente (HTTPS)<input className={`${inputClass} mt-1`} onChange={(event) => setSourceUrl(event.target.value)} type="url" value={sourceUrl}/></label></div>}
      <div className="sm:col-span-2"><button className="min-h-10 bg-olive px-3 text-sm font-semibold text-on-brand disabled:opacity-50" disabled={busy || !name.trim()} type="submit">{busy ? "Guardando…" : `Asociar ${kind === "restaurant" ? "plato" : "producto"}`}</button></div>
    </form>
    {loading ? <p className="text-sm text-ink/55">Cargando relaciones…</p> : relations.length ? <div className="divide-y divide-border border-y border-border bg-surface">{relations.map((relation) => { const label = relation.dishes?.[0]?.name ?? relation.products?.[0]?.name ?? "Sin nombre"; const relatedPrices = prices.filter((price) => kind === "restaurant" ? price.restaurant_dish_id === relation.id : price.market_product_id === relation.id); return <div className="px-3 py-3" key={relation.id}><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-ink">{label}</p><span className="text-xs text-ink/55">{(relation.is_available ?? relation.availability) === false ? "No disponible" : "Disponible"}</span></div>{relatedPrices.map((price) => <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2" key={price.id}><div><p className="text-xs font-medium text-ink">{new Intl.NumberFormat("es-UY", { style: "currency", currency: price.currency }).format(price.amount)} {price.sale_quantity ? `· ${price.sale_quantity} ${units.find((u) => u.code === price.sale_unit)?.display_name ?? price.sale_unit}` : price.unit ? `· ${price.unit}` : ""}</p><p className="text-[11px] text-ink/50">Observado {price.observed_at} · {price.status}</p></div><div className="flex gap-2">{price.status === "draft" && <button className="text-xs font-semibold text-olive" disabled={busy} onClick={() => changePrice(price, "published")} type="button">Publicar precio</button>}{price.status === "published" && <button className="text-xs font-semibold text-terracotta" disabled={busy} onClick={() => changePrice(price, "withdrawn")} type="button">Retirar</button>}</div></div>)}</div>; })}</div> : <p className="border-y border-border bg-surface px-3 py-4 text-sm text-ink/55">Todavía no hay platos o productos asociados.</p>}
  </section>;
}
