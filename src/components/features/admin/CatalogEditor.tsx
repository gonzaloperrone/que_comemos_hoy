"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getCatalogItemDetail, publishCatalogItem, saveCatalogItem, setCatalogItemStatus, type CatalogKind, type CatalogStatus, type ContactInput, type HourInput, type IngredientInput } from "@/app/admin/actions";
import { CatalogMediaManager, type CatalogImage } from "@/components/features/admin/CatalogMediaManager";
import { CatalogCommercialManager } from "@/components/features/admin/CatalogCommercialManager";
import { PermanentDeleteButton } from "@/components/features/admin/PermanentDeleteButton";
import { useToast } from "@/components/ui/ToastProvider";

export type AdminCatalogRow = { id: string; name: string; slug: string; description: string; status: CatalogStatus; address?: string | null; neighborhood?: string | null; city?: string | null; department?: string | null; price_level?: number | null; prep_minutes?: number | null; cook_minutes?: number | null; servings?: number | null; difficulty?: "easy" | "medium" | "hard" | null };
type CategoryOption = { id: string; name: string; scope: string; is_active: boolean; sort_order: number };
type ContactRow = ContactInput & { key: number };
type HourRow = HourInput & { key: number };
type IngredientRow = IngredientInput & { key: number };
type StepRow = { key: number; instruction: string };
const nouns = { restaurant: "restaurante", recipe: "receta", market: "mercado" } as const;
const weekdays = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const statusLabels: Record<CatalogStatus, string> = { draft: "Borrador", published: "Publicado", archived: "Archivado" };
const inputClass = "mt-1 min-h-10 w-full border border-border bg-surface px-3 py-2 text-sm font-normal text-ink outline-none focus:border-olive focus:ring-2 focus:ring-olive/15";

export function CatalogEditor({ entries, kind, title, categories }: { entries: AdminCatalogRow[]; kind: CatalogKind; title: string; categories: CategoryOption[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemStatus, setItemStatus] = useState<CatalogStatus>("draft");
  const [busy, setBusy] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CatalogStatus>("all");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [department, setDepartment] = useState("Montevideo");
  const [priceLevel, setPriceLevel] = useState("2");
  const [prepMinutes, setPrepMinutes] = useState("");
  const [cookMinutes, setCookMinutes] = useState("");
  const [servings, setServings] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard" | "">("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [primaryCategoryId, setPrimaryCategoryId] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [steps, setSteps] = useState<StepRow[]>([]);
  const [reelUrl, setReelUrl] = useState("");
  const [reelLabel, setReelLabel] = useState("Ver Reel en Instagram");
  const [images, setImages] = useState<CatalogImage[]>([]);
  const [savedMessage, setSavedMessage] = useState("");
  const [relationLoadFailed, setRelationLoadFailed] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const autoEditRef = useRef<string | null>(null);
  const { showToast } = useToast();

  const filtered = useMemo(() => entries.filter((entry) => {
    const matchesText = `${entry.name} ${entry.slug} ${entry.neighborhood ?? ""}`.toLocaleLowerCase("es-UY").includes(query.toLocaleLowerCase("es-UY"));
    return matchesText && (statusFilter === "all" || entry.status === statusFilter);
  }), [entries, query, statusFilter]);

  function resetForm() {
    setEditingId(null); setItemStatus("draft"); setName(""); setSlug(""); setDescription(""); setAddress(""); setNeighborhood(""); setCity(""); setDepartment("Montevideo"); setPriceLevel("2"); setPrepMinutes(""); setCookMinutes(""); setServings(""); setDifficulty(""); setCategoryIds([]); setPrimaryCategoryId(""); setTagsText(""); setContacts([]); setHours([]); setIngredients([]); setSteps([]); setReelUrl(""); setReelLabel("Ver Reel en Instagram"); setImages([]); setSavedMessage(""); setRelationLoadFailed(false);
  }

  const startEdit = useCallback(async (entry: AdminCatalogRow) => {
    const detailPromise = getCatalogItemDetail(kind, entry.id);
    await Promise.resolve();
    setLoadingEdit(true); setSavedMessage("");
    const result = await detailPromise;
    setLoadingEdit(false);
    if (!result.ok) { showToast(result.error, "error"); return; }
    const item = result.item as AdminCatalogRow;
    setEditingId(item.id); setItemStatus(item.status); setName(item.name); setSlug(item.slug); setDescription(item.description ?? ""); setAddress(item.address ?? ""); setNeighborhood(item.neighborhood ?? ""); setCity(item.city ?? ""); setDepartment(item.department ?? "Montevideo"); setPriceLevel(String(item.price_level ?? 2)); setPrepMinutes(item.prep_minutes === null || item.prep_minutes === undefined ? "" : String(item.prep_minutes)); setCookMinutes(item.cook_minutes === null || item.cook_minutes === undefined ? "" : String(item.cook_minutes)); setServings(item.servings === null || item.servings === undefined ? "" : String(item.servings)); setDifficulty(item.difficulty ?? ""); setCategoryIds(result.categoryIds); setPrimaryCategoryId(result.primaryCategoryId); setTagsText(result.tags.join(", "));
    setContacts(result.contacts.map((row, index) => ({ key: index + 1, kind: row.kind, value: row.value, isPublic: row.is_public })));
    setHours(result.hours.map((row, index) => ({ key: index + 1, weekday: row.weekday, isClosed: row.is_closed, opensAt: row.opens_at ?? "", closesAt: row.closes_at ?? "" })));
    setIngredients(result.ingredients.map((row, index) => ({ key: index + 1, name: row.name, quantityValue: row.quantityValue, quantityText: row.quantityText ?? "", unit: row.unit ?? "" })));
    setSteps(result.steps.map((instruction, index) => ({ key: index + 1, instruction })));
    setReelUrl(result.links?.[0]?.url ?? ""); setReelLabel(result.links?.[0]?.label ?? "Ver Reel en Instagram");
    setImages(result.images as CatalogImage[]); setSavedMessage(result.warnings.join(" ")); setRelationLoadFailed(Boolean(result.relationLoadFailed));
    document.getElementById("admin-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [kind, showToast]);

  useEffect(() => {
    const requestedId = searchParams.get("edit");
    if (!requestedId || autoEditRef.current === requestedId) return;
    const requestedEntry = entries.find((entry) => entry.id === requestedId);
    if (!requestedEntry) return;

    autoEditRef.current = requestedId;
    const timeoutId = window.setTimeout(() => {
      void startEdit(requestedEntry);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [entries, searchParams, startEdit]);

  function addContact() { setContacts((rows) => [...rows, { key: Date.now(), kind: "phone", value: "", isPublic: true }]); }
  function addHour() { setHours((rows) => [...rows, { key: Date.now(), weekday: 1, isClosed: false, opensAt: "09:00", closesAt: "18:00" }]); }
  function addIngredient() { setIngredients((rows) => [...rows, { key: Date.now(), name: "", quantityValue: null, quantityText: "", unit: "" }]); }
  function addStep() { setSteps((rows) => [...rows, { key: Date.now(), instruction: "" }]); }
  function moveStep(index: number, direction: -1 | 1) {
    setSteps((rows) => {
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || index >= rows.length || targetIndex >= rows.length) return rows;
      const next = [...rows];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    if (relationLoadFailed) { showToast("No se guardó para evitar reemplazar relaciones que no pudieron cargarse. Reintentá abrir el registro.", "error"); return; }
    if (categoryIds.length && !primaryCategoryId) { showToast("Elegí cuál de las categorías es la principal.", "error"); return; }
    if (editingId && itemStatus === "published" && !window.confirm("Guardar cambios convertirá esta ficha en borrador y dejará de mostrarse públicamente hasta que vuelvas a publicarla. ¿Continuar?")) return;
    setBusy(true); setSavedMessage("");
    const result = await saveCatalogItem({
      kind, id: editingId ?? undefined, name, slug, description, address, neighborhood, city, department,
      priceLevel: kind === "restaurant" ? Number(priceLevel) : null,
      prepMinutes: kind === "recipe" && prepMinutes ? Number(prepMinutes) : null,
      cookMinutes: kind === "recipe" && cookMinutes ? Number(cookMinutes) : null,
      servings: kind === "recipe" && servings ? Number(servings) : null,
      difficulty: kind === "recipe" && difficulty ? difficulty : null,
      status: itemStatus === "archived" ? "archived" : "draft",
      categoryIds, primaryCategoryId,
      tags: tagsText.split(",").map((tag) => tag.trim()).filter(Boolean),
      contacts: contacts.map(({ kind: contactKind, value, isPublic }) => ({ kind: contactKind, value, isPublic })),
      hours: hours.map(({ weekday, isClosed, opensAt, closesAt }) => ({ weekday, isClosed, opensAt, closesAt })),
      ingredients: ingredients.map(({ name: ingredientName, quantityValue, quantityText, unit }) => ({ name: ingredientName, quantityValue: quantityValue === undefined ? null : quantityValue, quantityText, unit })),
      steps: steps.map((step) => step.instruction), reelUrl, reelLabel,
    });
    setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo guardar.", "error"); return; }
    setEditingId(result.id ?? editingId);
    setItemStatus("draft");
    if (result.warning) { setSavedMessage(result.warning); showToast("Se guardaron los datos principales con observaciones.", "info"); }
    else showToast("Borrador guardado.", "success");
    router.refresh();
  }

  async function changeStatus(entry: AdminCatalogRow, status: "draft" | "archived") {
    const label = status === "archived" ? "archivar" : "restaurar como borrador";
    if (!window.confirm(`¿Querés ${label} «${entry.name}»?`)) return;
    const result = await setCatalogItemStatus(kind, entry.id, status);
    if (!result.ok) showToast(result.error ?? "No se pudo actualizar el estado.", "error"); else { showToast(status === "archived" ? "Contenido archivado." : "Contenido restaurado como borrador.", "success"); router.refresh(); }
  }

  async function publish() {
    if (!editingId || busy) return;
    if (!window.confirm(`¿Publicar «${name}»? El contenido quedará visible cuando el catálogo público esté conectado.`)) return;
    setBusy(true); const result = await publishCatalogItem(kind, editingId); setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo publicar.", "error"); return; }
    setItemStatus("published"); showToast("Contenido publicado en el catálogo.", "success"); router.refresh();
  }

  return <div className="space-y-7">
    <section aria-label="Listado de contenido" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold text-ink">Registros de {title.toLocaleLowerCase("es-UY")}</h2><button className="min-h-9 border border-border px-3 text-sm font-semibold text-ink hover:bg-muted" onClick={() => { resetForm(); document.getElementById("admin-editor")?.scrollIntoView({ behavior: "smooth" }); }} type="button">+ Nuevo {nouns[kind]}</button></div>
      <div className="flex flex-col gap-2 sm:flex-row"><input aria-label="Buscar contenido" className="min-h-10 min-w-0 flex-1 border border-border bg-surface px-3 text-sm text-ink" onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, slug o barrio…" value={query}/><select aria-label="Filtrar por estado" className="min-h-10 border border-border bg-surface px-3 text-sm text-ink sm:w-44" onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} value={statusFilter}><option value="all">Todos los estados</option><option value="draft">Borradores</option><option value="published">Publicados</option><option value="archived">Archivados</option></select></div>
      <div className="hidden border-y border-border bg-surface md:block"><div className="grid grid-cols-[minmax(0,1fr)_140px_180px] gap-3 border-b border-border bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink/55"><span>Nombre</span><span>Estado</span><span className="text-right">Acciones</span></div>{filtered.map((entry) => <div className="grid grid-cols-[minmax(0,1fr)_140px_180px] items-center gap-3 border-b border-border px-3 py-3 last:border-0" key={entry.id}><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{entry.name}</p><p className="truncate text-xs text-ink/50">{entry.slug}{entry.neighborhood ? ` · ${entry.neighborhood}` : ""}</p></div><span className={`text-xs ${entry.status === "published" ? "text-olive" : "text-ink/55"}`}>{statusLabels[entry.status]}</span><div className="flex justify-end gap-2"><button className="text-xs font-semibold text-olive hover:underline" onClick={() => startEdit(entry)} type="button">Editar</button>{entry.status === "archived" ? <><button className="text-xs font-semibold text-ink/60 hover:underline" onClick={() => changeStatus(entry, "draft")} type="button">Restaurar</button><PermanentDeleteButton id={entry.id} kind={kind} name={entry.name} slug={entry.slug}/></> : <button className="text-xs font-semibold text-terracotta hover:underline" onClick={() => changeStatus(entry, "archived")} type="button">Archivar</button>}</div></div>)}</div>
      <div className="space-y-2 md:hidden">{filtered.map((entry) => <article className="border-b border-border bg-surface px-3 py-3" key={entry.id}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold text-ink">{entry.name}</h3><p className="mt-0.5 truncate text-xs text-ink/50">{entry.slug}</p><p className="mt-1 text-xs text-ink/60">{statusLabels[entry.status]}</p></div><button className="min-h-9 shrink-0 border border-border px-3 text-xs font-semibold text-olive" onClick={() => startEdit(entry)} type="button">Editar</button></div><div className="mt-2 flex gap-3">{entry.status === "archived" ? <><button className="text-xs font-semibold text-ink/60" onClick={() => changeStatus(entry, "draft")} type="button">Restaurar</button><PermanentDeleteButton id={entry.id} kind={kind} name={entry.name} slug={entry.slug}/></> : <button className="text-xs font-semibold text-terracotta" onClick={() => changeStatus(entry, "archived")} type="button">Archivar</button>}</div></article>)}</div>
      {!filtered.length && <p className="border-y border-border bg-surface px-3 py-5 text-sm text-ink/55">No hay registros que coincidan con la búsqueda.</p>}
    </section>

    <form className="scroll-mt-20 space-y-5 border-t border-border pt-6" id="admin-editor" onSubmit={submit}>
      <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Editor de contenido</p><h2 className="mt-1 text-xl font-semibold text-ink">{editingId ? `Editar ${name || nouns[kind]}` : `Crear ${nouns[kind]}`}</h2><p className="mt-1 text-sm text-ink/60">Guardá primero un borrador. La publicación se realiza desde una acción separada.</p></div>{editingId && <span className="text-xs text-ink/55">ID: {editingId.slice(0, 8)}…</span>}</header>

      <fieldset className="space-y-4"><legend className="mb-3 text-sm font-semibold text-ink">1. Información general</legend><div className="grid gap-3 sm:grid-cols-2"><Field label="Nombre *"><input className={inputClass} maxLength={160} onChange={(event) => { setName(event.target.value); if (!editingId) setSlug(slugify(event.target.value)); }} required value={name}/></Field><Field label="Slug / identificador *"><input className={inputClass} maxLength={180} onChange={(event) => setSlug(event.target.value)} required value={slug}/></Field><Field className="sm:col-span-2" label="Descripción *"><textarea className={`${inputClass} min-h-24`} maxLength={5000} onChange={(event) => setDescription(event.target.value)} required rows={4} value={description}/></Field></div></fieldset>

      {kind !== "recipe" && <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">2. Ubicación y datos comerciales</legend><div className="grid gap-3 sm:grid-cols-2"><Field label="Dirección"><input className={inputClass} onChange={(event) => setAddress(event.target.value)} value={address}/></Field><Field label="Barrio"><input className={inputClass} onChange={(event) => setNeighborhood(event.target.value)} value={neighborhood}/></Field><Field label="Ciudad"><input className={inputClass} onChange={(event) => setCity(event.target.value)} value={city}/></Field><Field label="Departamento"><select className={inputClass} onChange={(event) => setDepartment(event.target.value)} value={department}>{["Montevideo", "Canelones", "Maldonado", "Colonia", "Rocha", "San José", "Florida", "Durazno", "Flores", "Lavalleja", "Paysandú", "Río Negro", "Rivera", "Salto", "Soriano", "Tacuarembó", "Treinta y Tres", "Artigas", "Cerro Largo"].map((item) => <option key={item}>{item}</option>)}</select></Field>{kind === "restaurant" && <Field label="Nivel de precios"><select className={inputClass} onChange={(event) => setPriceLevel(event.target.value)} value={priceLevel}><option value="1">$</option><option value="2">$$</option><option value="3">$$$</option><option value="4">$$$$</option></select></Field>}</div></fieldset>}

      {kind === "recipe" && <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">2. Tiempos, porciones y dificultad</legend><div className="grid gap-3 sm:grid-cols-4"><Field label="Preparación (min)"><input className={inputClass} min="0" onChange={(event) => setPrepMinutes(event.target.value)} type="number" value={prepMinutes}/></Field><Field label="Cocción (min)"><input className={inputClass} min="0" onChange={(event) => setCookMinutes(event.target.value)} type="number" value={cookMinutes}/></Field><Field label="Porciones"><input className={inputClass} min="1" onChange={(event) => setServings(event.target.value)} type="number" value={servings}/></Field><Field label="Dificultad"><select className={inputClass} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} value={difficulty}><option value="">Sin definir</option><option value="easy">Fácil</option><option value="medium">Media</option><option value="hard">Difícil</option></select></Field></div></fieldset>}

      <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">{kind === "recipe" ? "3" : "3"}. Categorías y etiquetas</legend><p className="text-xs text-ink/55">Para publicar se exige exactamente una categoría principal. Podés seleccionar categorías adicionales.</p><div className="grid gap-2 sm:grid-cols-2">{categories.filter((category) => category.is_active || categoryIds.includes(category.id)).map((category) => <label className="flex min-h-10 items-center gap-2 border border-border bg-surface px-3 text-sm" key={category.id}><input checked={categoryIds.includes(category.id)} onChange={(event) => { setCategoryIds((current) => event.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id)); if (!event.target.checked && primaryCategoryId === category.id) setPrimaryCategoryId(""); if (event.target.checked && !primaryCategoryId) setPrimaryCategoryId(category.id); }} type="checkbox"/><span className="min-w-0 flex-1 text-ink">{category.name}</span><input aria-label={`Marcar ${category.name} como principal`} checked={primaryCategoryId === category.id} disabled={!categoryIds.includes(category.id)} onChange={() => setPrimaryCategoryId(category.id)} type="radio" name="primary-category"/></label>)}</div>{!categories.length && <p className="text-xs text-terracotta">Todavía no hay categorías activas para esta sección. Crealas en Categorías y catálogos.</p>}<Field label="Etiquetas (separadas por coma)"><input className={inputClass} onChange={(event) => setTagsText(event.target.value)} placeholder="Ej.: pastas, casero, vegetariano" value={tagsText}/></Field></fieldset>

      {kind !== "recipe" && <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">4. Contactos y redes</legend>{contacts.map((contact) => <div className="grid gap-2 border-b border-border pb-3 sm:grid-cols-[150px_1fr_auto_auto]" key={contact.key}><select aria-label="Tipo de contacto" className={inputClass} onChange={(event) => updateRow(setContacts, contact.key, { kind: event.target.value as ContactInput["kind"] })} value={contact.kind}><option value="phone">Teléfono</option><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="website">Sitio web</option><option value="directions">Cómo llegar</option></select><input aria-label="Dato de contacto" className={inputClass} onChange={(event) => updateRow(setContacts, contact.key, { value: event.target.value })} placeholder="Teléfono o URL https://…" value={contact.value}/><label className="flex items-center gap-2 text-xs text-ink/65"><input checked={contact.isPublic} onChange={(event) => updateRow(setContacts, contact.key, { isPublic: event.target.checked })} type="checkbox"/>Público</label><button className="min-h-9 px-2 text-xs text-terracotta" onClick={() => setContacts((rows) => rows.filter((row) => row.key !== contact.key))} type="button">Quitar</button></div>)}<button className="min-h-9 text-sm font-semibold text-olive" onClick={addContact} type="button">+ Agregar contacto</button></fieldset>}

      {kind !== "recipe" && <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">5. Horarios</legend><p className="text-xs text-ink/55">Se admiten varias franjas por día y horarios que terminan después de medianoche. La base valida superposiciones.</p>{hours.map((row) => <div className="grid gap-2 border-b border-border pb-3 sm:grid-cols-[130px_110px_1fr_1fr_auto]" key={row.key}><select aria-label="Día de la semana" className={inputClass} onChange={(event) => updateRow(setHours, row.key, { weekday: Number(event.target.value) })} value={row.weekday}>{weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}</select><label className="flex items-center gap-2 text-xs text-ink/65"><input checked={row.isClosed} onChange={(event) => updateRow(setHours, row.key, { isClosed: event.target.checked })} type="checkbox"/>Cerrado</label><input aria-label="Hora de apertura" className={inputClass} disabled={row.isClosed} onChange={(event) => updateRow(setHours, row.key, { opensAt: event.target.value })} type="time" value={row.opensAt ?? ""}/><input aria-label="Hora de cierre" className={inputClass} disabled={row.isClosed} onChange={(event) => updateRow(setHours, row.key, { closesAt: event.target.value })} type="time" value={row.closesAt ?? ""}/><button className="min-h-9 px-2 text-xs text-terracotta" onClick={() => setHours((rows) => rows.filter((item) => item.key !== row.key))} type="button">Quitar</button></div>)}<button className="min-h-9 text-sm font-semibold text-olive" onClick={addHour} type="button">+ Agregar franja horaria</button></fieldset>}

      {kind !== "recipe" && editingId && <CatalogCommercialManager kind={kind} parentId={editingId}/> }

      {kind === "recipe" && <><fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">4. Ingredientes</legend>{ingredients.map((row, index) => <div className="grid gap-2 border-b border-border pb-3 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto]" key={row.key}><input aria-label={`Ingrediente ${index + 1}`} className={inputClass} onChange={(event) => updateRow(setIngredients, row.key, { name: event.target.value })} placeholder="Ingrediente" value={row.name}/><input aria-label="Cantidad numérica" className={inputClass} onChange={(event) => updateRow(setIngredients, row.key, { quantityValue: event.target.value ? Number(event.target.value) : null, quantityText: "" })} placeholder="Cantidad" type="number" value={row.quantityValue ?? ""}/><input aria-label="Cantidad textual" className={inputClass} onChange={(event) => updateRow(setIngredients, row.key, { quantityText: event.target.value, quantityValue: null })} placeholder="O texto: a gusto" value={row.quantityText ?? ""}/><input aria-label="Unidad" className={inputClass} onChange={(event) => updateRow(setIngredients, row.key, { unit: event.target.value })} placeholder="Unidad" value={row.unit ?? ""}/><button className="min-h-9 px-2 text-xs text-terracotta" onClick={() => setIngredients((rows) => rows.filter((item) => item.key !== row.key))} type="button">Quitar</button></div>)}<button className="min-h-9 text-sm font-semibold text-olive" onClick={addIngredient} type="button">+ Agregar ingrediente</button></fieldset><fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">5. Preparación</legend>{steps.map((step, index) => <div className="flex items-start gap-2" key={step.key}><span className="mt-3 w-6 shrink-0 text-xs font-semibold text-ink/55">{index + 1}.</span><textarea aria-label={`Paso ${index + 1}`} className={`${inputClass} min-h-16`} onChange={(event) => updateRow(setSteps, step.key, { instruction: event.target.value })} placeholder="Describí este paso…" rows={2} value={step.instruction}/><div className="mt-1 flex shrink-0 flex-col"><button aria-label="Subir paso" className="h-8 w-8 text-ink/60" disabled={index === 0} onClick={() => moveStep(index, -1)} type="button">↑</button><button aria-label="Bajar paso" className="h-8 w-8 text-ink/60" disabled={index === steps.length - 1} onClick={() => moveStep(index, 1)} type="button">↓</button><button aria-label="Quitar paso" className="h-8 w-8 text-terracotta" onClick={() => setSteps((rows) => rows.filter((row) => row.key !== step.key))} type="button">×</button></div></div>)}<button className="min-h-9 text-sm font-semibold text-olive" onClick={addStep} type="button">+ Agregar paso</button></fieldset></>}

      <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">{kind === "recipe" ? "6" : "6"}. Video / Reel</legend><Field label="URL del Reel de Instagram"><input className={inputClass} onChange={(event) => setReelUrl(event.target.value)} placeholder="https://www.instagram.com/reel/..." type="url" value={reelUrl}/></Field><Field label="Texto del enlace"><input className={inputClass} onChange={(event) => setReelLabel(event.target.value)} value={reelLabel}/></Field><p className="text-xs text-ink/55">El enlace abre el Reel original en Instagram. Requiere aplicar la migración de enlaces incluida en el paquete.</p></fieldset>

      <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">{kind === "recipe" ? "7" : "7"}. Fotografías</legend>{editingId ? <CatalogMediaManager contentId={editingId} images={images} kind={kind} onChange={setImages}/> : <p className="border border-dashed border-border bg-muted/30 p-4 text-sm text-ink/60">Guardá primero el borrador para habilitar la carga de fotografías y la galería.</p>}</fieldset>

      <fieldset className="space-y-3 border-t border-border pt-5"><legend className="mb-2 text-sm font-semibold text-ink">Publicación</legend><div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-xs text-ink/55">Estado actual</span><p className="text-sm font-semibold text-ink">{statusLabels[itemStatus]}</p><p className="mt-1 max-w-xl text-xs text-ink/55">Guardar crea o actualiza un borrador. Publicar es una acción separada y valida las categorías y pasos requeridos.</p></div>{editingId && <Link className="text-sm font-semibold text-olive hover:underline" href={`/admin/vista-previa/${kind}/${editingId}`} target="_blank">Previsualizar borrador ↗</Link>}</div></fieldset>
      {savedMessage && <p className="border-l-4 border-terracotta bg-muted px-3 py-2 text-sm text-ink">{savedMessage}</p>}
      <div className="sticky bottom-0 z-20 -mx-1 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-cream/95 px-1 py-3 backdrop-blur"><button className="min-h-10 px-3 text-sm font-medium text-ink/65 hover:bg-muted" onClick={resetForm} type="button">Cancelar / nuevo</button><div className="flex flex-wrap gap-2"><button className="min-h-10 border border-border bg-surface px-3 text-sm font-semibold text-ink disabled:opacity-50" disabled={busy || !editingId || relationLoadFailed} onClick={publish} type="button">{busy ? "Procesando…" : "Publicar"}</button><button className="min-h-10 bg-olive px-4 text-sm font-semibold text-on-brand disabled:opacity-50" disabled={busy || loadingEdit || relationLoadFailed} type="submit">{busy ? "Guardando…" : "Guardar borrador"}</button></div></div>
    </form>
  </div>;
}

function updateRow<T extends { key: number }>(setter: React.Dispatch<React.SetStateAction<T[]>>, key: number, patch: Partial<T>) { setter((rows) => rows.map((row) => row.key === key ? { ...row, ...patch } : row)); }
function slugify(value: string) { return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function Field({ children, className = "", label }: { children: React.ReactNode; className?: string; label: string }) { return <label className={`block text-sm font-medium text-ink ${className}`}>{label}{children}</label>; }
