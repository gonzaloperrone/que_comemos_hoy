"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

export type CatalogKind = "restaurant" | "recipe" | "market";
export type CatalogStatus = "draft" | "published" | "archived";
export type ContactInput = { kind: "phone" | "whatsapp" | "instagram" | "website" | "directions"; value: string; isPublic: boolean };
export type HourInput = { weekday: number; isClosed: boolean; opensAt?: string; closesAt?: string };
export type IngredientInput = { name: string; quantityValue?: number | null; quantityText?: string; unit?: string };
export type CatalogItemInput = {
  kind: CatalogKind; id?: string; name: string; slug: string; description: string;
  address?: string; neighborhood?: string; city?: string; department?: string; priceLevel?: number | null;
  status: "draft" | "archived"; prepMinutes?: number | null; cookMinutes?: number | null; servings?: number | null;
  difficulty?: "easy" | "medium" | "hard" | null; categoryIds?: string[]; primaryCategoryId?: string;
  tags?: string[]; contacts?: ContactInput[]; hours?: HourInput[];
  ingredients?: IngredientInput[]; steps?: string[]; reelUrl?: string; reelLabel?: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TABLES = { restaurant: "restaurants", recipe: "recipes", market: "markets" } as const;
const CATEGORY_TABLES = { restaurant: "restaurant_categories", recipe: "recipe_categories", market: "market_categories" } as const;
const TAG_TABLES = { restaurant: "restaurant_tags", recipe: "recipe_tags", market: "market_tags" } as const;
const IMAGE_TABLES = { restaurant: "restaurant_images", recipe: "recipe_images", market: "market_images" } as const;
const CONTACT_TABLES = { restaurant: "restaurant_contacts", market: "market_contacts" } as const;
const HOURS_TABLES = { restaurant: "restaurant_hours", market: "market_hours" } as const;

function normalizedSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error("Tu sesión venció. Iniciá sesión nuevamente.");
  const { data: role, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (roleError || role?.role !== "admin") throw new Error("No tenés permisos para administrar el catálogo.");
  return { supabase, user };
}

function actionError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("permission denied") || message.includes("42501")) return "La base de datos rechazó esta operación por permisos. No se modificaron permisos automáticamente.";
  if (message.includes("superponen")) return "Los horarios se superponen. Revisá las franjas del mismo día y las que continúan después de medianoche.";
  if (message.includes("duplicate key") || message.includes("23505")) return "Ya existe un registro con ese nombre o identificador.";
  return message || fallback;
}

export async function getCatalogItemDetail(kind: CatalogKind, id: string) {
  try {
    const { supabase } = await requireAdmin();
    if (!UUID.test(id) || !Object.hasOwn(TABLES, kind)) return { ok: false as const, error: "Registro no válido." };
    const table = TABLES[kind];
    const { data: item, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    if (error || !item) return { ok: false as const, error: "No encontramos ese registro." };

    const [categoryResult, tagResult, contactResult, hourResult, ingredientResult, stepResult, imageResult, linkResult] = await Promise.all([
      supabase.from(CATEGORY_TABLES[kind]).select("category_id,is_primary,sort_order").eq(`${kind === "restaurant" ? "restaurant" : kind}_id`, id).order("sort_order"),
      supabase.from(TAG_TABLES[kind]).select("tag_id,sort_order").eq(`${kind}_id`, id).order("sort_order"),
      kind === "recipe" ? Promise.resolve({ data: [], error: null }) : supabase.from(CONTACT_TABLES[kind]).select("kind,value,is_public,sort_order").eq(`${kind}_id`, id).order("sort_order"),
      kind === "recipe" ? Promise.resolve({ data: [], error: null }) : supabase.from(HOURS_TABLES[kind]).select("weekday,is_closed,opens_at,closes_at,sort_order").eq(`${kind}_id`, id).order("weekday").order("sort_order"),
      kind === "recipe" ? supabase.from("recipe_ingredients").select("ingredient_id,quantity_value,quantity_text,unit,sort_order,ingredients(name)").eq("recipe_id", id).order("sort_order") : Promise.resolve({ data: [], error: null }),
      kind === "recipe" ? supabase.from("recipe_steps").select("instruction,step_number").eq("recipe_id", id).order("step_number") : Promise.resolve({ data: [], error: null }),
      supabase.from(IMAGE_TABLES[kind]).select("id,storage_path,alt_text,origin_type,source_url,credit,rights_reference,moderation_status,is_cover,sort_order").eq(`${kind}_id`, id).order("sort_order"),
      supabase.from("content_links").select("id,kind,url,label,sort_order").eq(`${kind}_id`, id).order("sort_order"),
    ]);

    const tagIds = (tagResult.data ?? []).map((row: { tag_id: string }) => row.tag_id);
    const tagsResult = tagIds.length ? await supabase.from("tags").select("id,name").in("id", tagIds) : { data: [], error: null };
    const tagNames = new Map((tagsResult.data ?? []).map((tag: { id: string; name: string }) => [tag.id, tag.name]));
    const admin = createAdminServerClient();
    const images = await Promise.all((imageResult.data ?? []).map(async (image: Record<string, unknown>) => {
      const path = String(image.storage_path);
      if (image.moderation_status === "approved") {
        const { data } = admin.storage.from("catalog-public").getPublicUrl(path);
        return { ...image, url: data.publicUrl };
      }
      const { data } = await admin.storage.from("catalog-staging").createSignedUrl(path, 900);
      return { ...image, url: data?.signedUrl ?? null };
    }));
    const categoryError = categoryResult.error;
    const relatedError = tagResult.error || contactResult.error || hourResult.error || ingredientResult.error || stepResult.error || imageResult.error;
    return {
      ok: true as const,
      item,
      categoryIds: (categoryResult.data ?? []).map((row: { category_id: string }) => row.category_id),
      primaryCategoryId: (categoryResult.data ?? []).find((row: { is_primary: boolean }) => row.is_primary)?.category_id ?? "",
      tags: (tagResult.data ?? []).map((row: { tag_id: string }) => tagNames.get(row.tag_id)).filter(Boolean),
      contacts: contactResult.data ?? [], hours: hourResult.data ?? [],
      ingredients: (ingredientResult.data ?? []).map((row: { ingredients?: { name?: string }[] | null; quantity_value: number | null; quantity_text: string | null; unit: string | null }) => ({ name: row.ingredients?.[0]?.name ?? "", quantityValue: row.quantity_value, quantityText: row.quantity_text, unit: row.unit })),
      steps: (stepResult.data ?? []).map((row: { instruction: string }) => row.instruction),
      images, links: linkResult.error ? [] : (linkResult.data ?? []),
      relationLoadFailed: Boolean(categoryError || relatedError),
      warnings: [categoryError ? "No se pudieron cargar las categorías asociadas." : "", relatedError ? "Algunos datos relacionados no pudieron cargarse." : "", linkResult.error ? "Los enlaces externos requieren aplicar la migración de CMS incluida en el paquete." : ""].filter(Boolean),
    };
  } catch (error) {
    return { ok: false as const, error: actionError(error, "No se pudo cargar el registro.") };
  }
}

export async function saveCatalogItem(input: CatalogItemInput): Promise<{ ok: boolean; id?: string; warning?: string; error?: string }> {
  try {
    const { supabase, user } = await requireAdmin();
    if (!input || !Object.hasOwn(TABLES, input.kind) || !["draft", "archived"].includes(input.status)) return { ok: false, error: "Revisá el tipo y el estado seleccionados." };
    if (input.id && !UUID.test(input.id)) return { ok: false, error: "El registro seleccionado no es válido." };
    const name = String(input.name ?? "").trim();
    const description = String(input.description ?? "").trim();
    const slug = normalizedSlug(input.slug || name);
    if (!name || !description || !slug) return { ok: false, error: "El nombre, la descripción y el identificador son obligatorios." };
    if (name.length > 160 || description.length > 5000 || slug.length > 180) return { ok: false, error: "Uno de los campos supera el largo permitido." };
    if (input.kind === "restaurant" && input.priceLevel !== undefined && input.priceLevel !== null && (!Number.isInteger(input.priceLevel) || input.priceLevel < 1 || input.priceLevel > 4)) return { ok: false, error: "El nivel de precios debe estar entre 1 y 4." };
    if (input.kind === "recipe") {
      if (input.prepMinutes !== undefined && input.prepMinutes !== null && (!Number.isInteger(input.prepMinutes) || input.prepMinutes < 0)) return { ok: false, error: "El tiempo de preparación debe ser un número entero no negativo." };
      if (input.cookMinutes !== undefined && input.cookMinutes !== null && (!Number.isInteger(input.cookMinutes) || input.cookMinutes < 0)) return { ok: false, error: "El tiempo de cocción debe ser un número entero no negativo." };
      if (input.servings !== undefined && input.servings !== null && (!Number.isInteger(input.servings) || input.servings <= 0)) return { ok: false, error: "Las porciones deben ser un entero mayor que cero." };
    }
    if ((input.reelLabel ?? "").trim().length > 120) return { ok: false, error: "El texto del enlace al Reel no puede superar 120 caracteres." };
    if (input.categoryIds && input.categoryIds.length > 20) return { ok: false, error: "Seleccionaste demasiadas categorías." };
    if (input.categoryIds && new Set(input.categoryIds).size !== input.categoryIds.length) return { ok: false, error: "Hay categorías repetidas en la selección." };
    if (input.categoryIds?.some((categoryId) => !UUID.test(categoryId))) return { ok: false, error: "Hay una categoría no válida." };
    if (input.categoryIds?.length && (!input.primaryCategoryId || !input.categoryIds.includes(input.primaryCategoryId))) return { ok: false, error: "Elegí una categoría principal entre las seleccionadas." };

    // Validate every replaceable relation before changing the main row or deleting existing relations.
    const contacts = (input.contacts ?? []).filter((row) => String(row.value ?? "").trim()).slice(0, 20);
    for (const contact of contacts) {
      if (!["phone", "whatsapp", "instagram", "website", "directions"].includes(contact.kind)) return { ok: false, error: "Hay un tipo de contacto no válido." };
      if (contact.value.trim().length > 300) return { ok: false, error: "Un dato de contacto supera los 300 caracteres." };
      if (["instagram", "website", "directions"].includes(contact.kind) && !isValidHttpsUrl(contact.value.trim())) return { ok: false, error: "Las URLs de Instagram, sitio web y cómo llegar deben ser HTTPS válidas." };
    }
    const hours = (input.hours ?? []).filter((row) => row.isClosed || (row.opensAt && row.closesAt));
    for (const hour of hours) {
      if (!Number.isInteger(hour.weekday) || hour.weekday < 0 || hour.weekday > 6) return { ok: false, error: "Seleccioná un día válido para cada horario." };
      if (!hour.isClosed && (!/^\d{2}:\d{2}$/.test(hour.opensAt ?? "") || !/^\d{2}:\d{2}$/.test(hour.closesAt ?? ""))) return { ok: false, error: "Completá correctamente la apertura y el cierre de cada horario." };
    }
    const ingredients = (input.ingredients ?? []).filter((row) => String(row.name ?? "").trim()).slice(0, 100);
    const ingredientNames = ingredients.map((row) => row.name.trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " "));
    if (new Set(ingredientNames).size !== ingredientNames.length) return { ok: false, error: "Hay ingredientes repetidos en la receta." };
    for (const ingredient of ingredients) {
      const hasNumeric = ingredient.quantityValue !== null && ingredient.quantityValue !== undefined;
      const hasText = Boolean(ingredient.quantityText?.trim());
      if (hasNumeric && (!Number.isFinite(ingredient.quantityValue) || Number(ingredient.quantityValue) < 0)) return { ok: false, error: `La cantidad de «${ingredient.name.trim()}» debe ser un número no negativo.` };
      if (hasNumeric && hasText) return { ok: false, error: `El ingrediente «${ingredient.name.trim()}» no puede tener cantidad numérica y textual al mismo tiempo.` };
    }
    const steps = (input.steps ?? []).map((step) => String(step ?? "").trim()).filter(Boolean).slice(0, 100);
    if (input.reelUrl?.trim() && (!isValidHttpsUrl(input.reelUrl.trim()) || !isInstagramUrl(input.reelUrl.trim()))) return { ok: false, error: "El enlace del Reel debe ser una URL HTTPS válida de Instagram." };

    const common = { name, slug, description, status: input.status };
    let values: Record<string, unknown>;
    if (input.kind === "recipe") values = { ...common, prep_minutes: input.prepMinutes ?? null, cook_minutes: input.cookMinutes ?? null, servings: input.servings ?? null, difficulty: input.difficulty ?? null };
    else values = { ...common, address: input.address?.trim() || null, neighborhood: input.neighborhood?.trim() || null, city: input.city?.trim() || null, department: input.department?.trim() || null, ...(input.kind === "restaurant" ? { price_level: input.priceLevel ?? null } : {}) };

    let saved;
    if (input.id) saved = await supabase.from(TABLES[input.kind]).update(values).eq("id", input.id).select("id").maybeSingle();
    else saved = await supabase.from(TABLES[input.kind]).insert({ ...values, status: "draft" }).select("id").maybeSingle();
    if (saved.error || !saved.data?.id) return { ok: false, error: actionError(saved.error, "No se pudo guardar el registro principal.") };
    const id = saved.data.id as string;

    // Categorías: se reemplaza la relación específica manteniendo exactamente una principal cuando se elige alguna.
    const relationTable = CATEGORY_TABLES[input.kind];
    const fk = `${input.kind}_id`;
    const { data: validCategories, error: categoriesError } = input.categoryIds?.length
      ? await supabase.from("categories").select("id,scope").in("id", input.categoryIds)
      : { data: [], error: null };
    if (categoriesError) return { ok: true, id, warning: "Los datos principales se guardaron, pero no se pudieron validar las categorías." };
    if (input.categoryIds?.length && (validCategories?.length !== input.categoryIds.length || validCategories.some((row: { scope: string }) => row.scope !== input.kind))) return { ok: true, id, warning: "Los datos principales se guardaron, pero una categoría no corresponde a esta sección." };
    const { error: deleteCategoriesError } = await supabase.from(relationTable).delete().eq(fk, id);
    if (deleteCategoriesError) return { ok: true, id, warning: "Los datos principales se guardaron, pero no se pudieron actualizar las categorías." };
    if (input.categoryIds?.length) {
      const rows = input.categoryIds.map((categoryId, index) => ({ [fk]: id, category_id: categoryId, scope: input.kind, is_primary: categoryId === input.primaryCategoryId, sort_order: index }));
      const { error } = await supabase.from(relationTable).insert(rows);
      if (error) return { ok: true, id, warning: actionError(error, "Los datos principales se guardaron, pero falló la relación de categorías.") };
    }

    // Tags: crea únicamente etiquetas nuevas solicitadas por el administrador y evita duplicados normalizados.
    const tagNames = [...new Set((input.tags ?? []).map((value) => value.trim()).filter(Boolean))].slice(0, 30);
    const tagIds: string[] = [];
    for (const tagName of tagNames) {
      const normalized = normalizedSlug(tagName);
      if (!normalized) continue;
      let { data: tag } = await supabase.from("tags").select("id").eq("normalized_slug", normalized).maybeSingle();
      if (!tag) {
        const created = await supabase.from("tags").insert({ name: tagName, normalized_slug: normalized, is_active: true }).select("id").maybeSingle();
        if (created.error || !created.data) return { ok: true, id, warning: "El contenido se guardó, pero no se pudo crear una etiqueta." };
        tag = created.data;
      }
      tagIds.push(tag.id);
    }
    const tagTable = TAG_TABLES[input.kind];
    const { error: tagDeleteError } = await supabase.from(tagTable).delete().eq(fk, id);
    if (tagDeleteError) return { ok: true, id, warning: "El contenido se guardó, pero no se pudieron actualizar las etiquetas." };
    if (tagIds.length) {
      const { error } = await supabase.from(tagTable).insert(tagIds.map((tagId, index) => ({ [fk]: id, tag_id: tagId, sort_order: index })));
      if (error) return { ok: true, id, warning: "El contenido se guardó, pero no se pudieron asociar todas las etiquetas." };
    }

    if (input.kind !== "recipe") {
      const contactTable = CONTACT_TABLES[input.kind];
      const { error: contactDeleteError } = await supabase.from(contactTable).delete().eq(fk, id);
      if (contactDeleteError) return { ok: true, id, warning: "El contenido se guardó, pero no se pudieron actualizar los contactos." };
      if (contacts.length) {
        const { error } = await supabase.from(contactTable).insert(contacts.map((row, index) => ({ [fk]: id, kind: row.kind, value: row.value.trim(), is_public: row.isPublic, sort_order: index })));
        if (error) return { ok: true, id, warning: actionError(error, "El contenido se guardó, pero no se pudieron guardar todos los contactos.") };
      }

      const hoursTable = HOURS_TABLES[input.kind];
      const { error: hoursDeleteError } = await supabase.from(hoursTable).delete().eq(fk, id);
      if (hoursDeleteError) return { ok: true, id, warning: "El contenido se guardó, pero no se pudieron actualizar los horarios." };
      if (hours.length) {
        const { error } = await supabase.from(hoursTable).insert(hours.map((row, index) => ({ [fk]: id, weekday: row.weekday, is_closed: row.isClosed, opens_at: row.isClosed ? null : row.opensAt, closes_at: row.isClosed ? null : row.closesAt, sort_order: index })));
        if (error) return { ok: true, id, warning: actionError(error, "El contenido se guardó, pero no se pudieron guardar los horarios.") };
      }
    }

    if (input.kind === "recipe") {
      const { error: ingredientDeleteError } = await supabase.from("recipe_ingredients").delete().eq("recipe_id", id);
      if (ingredientDeleteError) return { ok: true, id, warning: "La receta se guardó, pero no se pudieron actualizar los ingredientes." };
      for (const [index, ingredient] of ingredients.entries()) {
        const ingredientName = ingredient.name.trim();
        const normalized = ingredientName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
        let { data: ingredientRow } = await supabase.from("ingredients").select("id").eq("normalized_name", normalized).maybeSingle();
        if (!ingredientRow) {
          const created = await supabase.from("ingredients").insert({ name: ingredientName, normalized_name: normalized }).select("id").maybeSingle();
          if (created.error || !created.data) return { ok: true, id, warning: `La receta se guardó, pero no se pudo registrar el ingrediente «${ingredientName}».` };
          ingredientRow = created.data;
        }
        const hasNumeric = ingredient.quantityValue !== null && ingredient.quantityValue !== undefined;
        const quantityText = ingredient.quantityText?.trim() || null;
        const { error } = await supabase.from("recipe_ingredients").insert({ recipe_id: id, ingredient_id: ingredientRow.id, quantity_value: hasNumeric ? ingredient.quantityValue : null, quantity_text: hasNumeric ? null : quantityText, unit: ingredient.unit?.trim() || null, sort_order: index });
        if (error) return { ok: true, id, warning: actionError(error, `No se pudo guardar el ingrediente «${ingredientName}».`) };
      }
      const { error: stepsDeleteError } = await supabase.from("recipe_steps").delete().eq("recipe_id", id);
      if (stepsDeleteError) return { ok: true, id, warning: "La receta se guardó, pero no se pudieron actualizar los pasos." };
      if (steps.length) {
        const { error } = await supabase.from("recipe_steps").insert(steps.map((instruction, index) => ({ recipe_id: id, step_number: index + 1, instruction })));
        if (error) return { ok: true, id, warning: actionError(error, "La receta se guardó, pero no se pudieron guardar los pasos.") };
      }
    }

    let warning: string | undefined;
    if (input.reelUrl?.trim()) {
      const { error: linkDeleteError } = await supabase.from("content_links").delete().eq(fk, id);
      if (linkDeleteError) warning = "El registro se guardó. Para habilitar enlaces a Reels, aplicá primero la migración de CMS incluida.";
      else {
        const { error } = await supabase.from("content_links").insert({ [fk]: id, kind: "instagram_reel", url: input.reelUrl.trim(), label: input.reelLabel?.trim() || "Ver Reel en Instagram", sort_order: 0 });
        if (error) warning = "El contenido se guardó, pero no se pudo guardar el enlace de Reel. Revisá la migración de CMS.";
      }
    } else {
      const { error } = await supabase.from("content_links").delete().eq(fk, id);
      if (error && error.code !== "42P01") warning = "El contenido se guardó, pero no se pudo limpiar el enlace anterior.";
    }

    await writeAdminAudit(user.id, input.id ? "save_draft" : "create_draft", input.kind, id, { name, status: input.status });
    revalidatePath("/admin");
    revalidatePath(`/admin/${input.kind === "restaurant" ? "restaurantes" : input.kind === "recipe" ? "recetas" : "mercados"}`);
    return { ok: true, id, warning };
  } catch (error) {
    return { ok: false, error: actionError(error, "No se pudo guardar el contenido.") };
  }
}

function isValidHttpsUrl(value: string) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function isInstagramUrl(value: string) {
  try { const host = new URL(value).hostname.toLowerCase(); return host === "instagram.com" || host.endsWith(".instagram.com"); } catch { return false; }
}

export async function publishCatalogItem(kind: CatalogKind, id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { user } = await requireAdmin();
    if (!UUID.test(id) || !Object.hasOwn(TABLES, kind)) return { ok: false, error: "Registro no válido." };
    const admin = createAdminServerClient();
    const { error } = await admin.rpc("publish_catalog_content", { actor_id: user.id, content_type: kind, content_id: id });
    if (error) return { ok: false, error: actionError(error, "No se pudo publicar. Revisá las validaciones del contenido.") };
    revalidatePath("/admin");
    revalidatePath(`/admin/${kind === "restaurant" ? "restaurantes" : kind === "recipe" ? "recetas" : "mercados"}`);
    revalidatePath(kind === "restaurant" ? "/restaurantes" : kind === "recipe" ? "/recetas" : "/mercados");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo publicar el contenido.") }; }
}

export async function setCatalogItemStatus(kind: CatalogKind, id: string, status: "draft" | "archived"): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireAdmin();
    if (!UUID.test(id) || !Object.hasOwn(TABLES, kind)) return { ok: false, error: "Registro no válido." };
    const { error } = await supabase.from(TABLES[kind]).update({ status }).eq("id", id);
    if (error) return { ok: false, error: actionError(error, "No se pudo actualizar el estado.") };
    await writeAdminAudit(user.id, status === "archived" ? "archive" : "restore_draft", kind, id);
    revalidatePath("/admin");
    revalidatePath(`/admin/${kind === "restaurant" ? "restaurantes" : kind === "recipe" ? "recetas" : "mercados"}`);
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo actualizar el estado.") }; }
}


export async function deleteCatalogItemPermanently(kind: CatalogKind, id: string) {
  try {
    const { user } = await requireAdmin();
    if (!UUID.test(id) || !Object.hasOwn(TABLES, kind)) return { ok: false, error: "Registro no válido." };
    const admin = createAdminServerClient();
    const { data, error } = await admin.rpc("admin_delete_archived_catalog_content", {
      target_actor_id: user.id,
      target_content_type: kind,
      target_content_id: id,
    });
    if (error) return { ok: false, error: actionError(error, "No se pudo eliminar el contenido de forma segura.") };
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.deleted) {
      const blockers = Array.isArray(result?.blockers) ? result.blockers : [];
      return { ok: false, error: blockers.length
        ? `No se puede eliminar permanentemente porque todavía tiene ${blockers.join(", ")}. Conservá el registro archivado o resolvé esas dependencias primero.`
        : "La base de datos no confirmó la eliminación." };
    }
    revalidatePath("/admin");
    revalidatePath(`/admin/${kind === "restaurant" ? "restaurantes" : kind === "recipe" ? "recetas" : "mercados"}`);
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo eliminar el registro.") }; }
}


export async function saveRecommendation(input: { id?: string; restaurantId: string; title: string; editorialText: string; visitedAt?: string | null }) {
  try {
    const { supabase, user } = await requireAdmin();
    if (input.id && !UUID.test(input.id)) return { ok: false, error: "Recomendación no válida." };
    if (!UUID.test(input.restaurantId)) return { ok: false, error: "Seleccioná un restaurante válido." };
    const title = input.title.trim();
    const editorialText = input.editorialText.trim();
    if (!title || !editorialText || title.length > 160 || editorialText.length > 3000) return { ok: false, error: "Completá un título y un texto editorial válidos." };
    const { data: restaurant, error: restaurantError } = await supabase.from("restaurants").select("id").eq("id", input.restaurantId).maybeSingle();
    if (restaurantError || !restaurant) return { ok: false, error: "No encontramos el restaurante seleccionado." };
    const values = { restaurant_id: input.restaurantId, title, editorial_text: editorialText, visited_at: input.visitedAt || null, status: "draft", published_at: null };
    const result = input.id
      ? await supabase.from("recommendations").update(values).eq("id", input.id).select("id").single()
      : await supabase.from("recommendations").insert(values).select("id").single();
    if (result.error || !result.data) return { ok: false, error: actionError(result.error, "No se pudo guardar la recomendación.") };
    await writeAdminAudit(user.id, input.id ? "update_draft" : "create_draft", "recommendation", result.data.id, { title });
    revalidatePath("/admin/recomendaciones");
    revalidatePath("/admin");
    return { ok: true, id: result.data.id };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo guardar la recomendación.") }; }
}

export async function setRecommendationStatus(id: string, status: "published" | "withdrawn" | "draft") {
  try {
    const { supabase, user } = await requireAdmin();
    if (!UUID.test(id)) return { ok: false, error: "Recomendación no válida." };
    const { data: recommendation, error: readError } = await supabase.from("recommendations").select("id,restaurant_id,title").eq("id", id).maybeSingle();
    if (readError || !recommendation) return { ok: false, error: "No encontramos la recomendación." };
    if (status === "published") {
      const { data: restaurant, error: parentError } = await supabase.from("restaurants").select("status").eq("id", recommendation.restaurant_id).maybeSingle();
      if (parentError || restaurant?.status !== "published") return { ok: false, error: "Primero publicá el restaurante asociado. Una recomendación no puede mostrarse antes que su ficha." };
    }
    const values = status === "published" ? { status, published_at: new Date().toISOString() } : { status, published_at: null };
    const { error } = await supabase.from("recommendations").update(values).eq("id", id);
    if (error) return { ok: false, error: actionError(error, "No se pudo actualizar la recomendación.") };
    await writeAdminAudit(user.id, status === "published" ? "publish" : status === "withdrawn" ? "withdraw" : "return_to_draft", "recommendation", id, { title: recommendation.title });
    revalidatePath("/admin/recomendaciones");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo actualizar la recomendación.") }; }
}

async function writeAdminAudit(actorId: string, action: string, entityType: string, entityId: string | null, details: Record<string, unknown> = {}) {
  try {
    const admin = createAdminServerClient();
    const { error } = await admin.rpc("record_admin_audit", {
      target_actor_id: actorId,
      target_action: action,
      target_entity_type: entityType,
      target_entity_id: entityId,
      target_details: details,
    });
    if (error) throw error;
  } catch {
    // La auditoría no debe convertir una operación de catálogo ya confirmada en un falso error.
  }
}

export async function saveCategory(input: { id?: string; scope: string; name: string; description?: string; sortOrder?: number; active: boolean }) {
  try {
    const { supabase, user } = await requireAdmin();
    if (input.id && !UUID.test(input.id)) return { ok: false, error: "Categoría no válida." };
    if (!["restaurant", "dish", "recipe", "market", "product"].includes(input.scope)) return { ok: false, error: "Ámbito de categoría no válido." };
    const name = input.name.trim(); const slug = normalizedSlug(name);
    if (!name || !slug || name.length > 100) return { ok: false, error: "Ingresá un nombre válido." };
    const values = { scope: input.scope, name, slug, description: input.description?.trim() || null, sort_order: Math.max(0, Math.round(input.sortOrder ?? 0)), is_active: input.active };
    const result = input.id ? await supabase.from("categories").update(values).eq("id", input.id).select("id").single() : await supabase.from("categories").insert(values).select("id").single();
    if (result.error) return { ok: false, error: actionError(result.error, "No se pudo guardar la categoría.") };
    await writeAdminAudit(user.id, input.id ? "update_category" : "create_category", "category", result.data.id, { name, scope: input.scope });
    revalidatePath("/admin/categorias");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo guardar la categoría.") }; }
}

export async function saveMarketSaleUnit(input: { code: string; displayName: string; active: boolean; sortOrder?: number }) {
  try {
    const { supabase, user } = await requireAdmin();
    const code = input.code.trim().toLowerCase().replace(/\s+/g, "_");
    const displayName = input.displayName.trim();
    if (!/^[a-z][a-z0-9_]{0,31}$/.test(code) || !displayName) return { ok: false, error: "Código o nombre de unidad no válido." };
    const { error } = await supabase.from("market_sale_units").upsert({ code, display_name: displayName, is_active: input.active, sort_order: Math.max(0, Math.round(input.sortOrder ?? 0)) }, { onConflict: "code" });
    if (error) return { ok: false, error: actionError(error, "No se pudo guardar la unidad.") };
    await writeAdminAudit(user.id, "save_market_sale_unit", "market_sale_unit", null, { code, active: input.active });
    revalidatePath("/admin/categorias");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo guardar la unidad.") }; }
}

export async function moderateReview(reviewId: string, action: "publish" | "reject" | "withdraw", reason?: string) {
  try {
    const { user } = await requireAdmin();
    if (!UUID.test(reviewId)) return { ok: false, error: "Reseña no válida." };
    if (action !== "publish" && !reason?.trim()) return { ok: false, error: "Ingresá un motivo para esta acción." };
    const admin = createAdminServerClient();
    const result = action === "publish"
      ? await admin.rpc("publish_review", { actor_id: user.id, review_id_value: reviewId })
      : action === "reject"
        ? await admin.rpc("reject_review", { actor_id: user.id, review_id_value: reviewId, rejection_reason: reason!.trim() })
        : await admin.rpc("withdraw_review", { actor_id: user.id, review_id_value: reviewId, withdrawal_reason: reason!.trim() });
    if (result.error) return { ok: false, error: actionError(result.error, "No se pudo moderar la reseña.") };
    revalidatePath("/admin/resenas");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo moderar la reseña.") }; }
}

export async function resolveReviewReport(reportId: string, status: "reviewed" | "dismissed" | "actioned", resolution: string) {
  try {
    const { user } = await requireAdmin();
    if (!UUID.test(reportId) || !resolution.trim()) return { ok: false, error: "Seleccioná una resolución válida." };
    const admin = createAdminServerClient();
    const { error } = await admin.rpc("resolve_review_report", { actor_id: user.id, report_id_value: reportId, next_status: status, resolution_text: resolution.trim() });
    if (error) return { ok: false, error: actionError(error, "No se pudo resolver la denuncia.") };
    revalidatePath("/admin/resenas");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo resolver la denuncia.") }; }
}

export async function saveTag(input: { name: string; active: boolean }) {
  try {
    const { supabase, user } = await requireAdmin();
    const name = input.name.trim(); const normalized = normalizedSlug(name);
    if (!name || !normalized || name.length > 80) return { ok: false, error: "Ingresá una etiqueta válida." };
    const { data: existing, error: findError } = await supabase.from("tags").select("id").eq("normalized_slug", normalized).maybeSingle();
    if (findError) return { ok: false, error: actionError(findError, "No se pudo consultar la etiqueta.") };
    const result = existing
      ? await supabase.from("tags").update({ name, is_active: input.active }).eq("id", existing.id).select("id").single()
      : await supabase.from("tags").insert({ name, normalized_slug: normalized, is_active: input.active }).select("id").single();
    if (result.error) return { ok: false, error: actionError(result.error, "No se pudo guardar la etiqueta.") };
    await writeAdminAudit(user.id, "save_tag", "tag", result.data.id, { name, active: input.active });
    revalidatePath("/admin/categorias");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo guardar la etiqueta.") }; }
}

export async function getCatalogAssociations(kind: "restaurant" | "market", parentId: string) {
  try {
    const { supabase } = await requireAdmin();
    if (!UUID.test(parentId)) return { ok: false as const, error: "Registro no válido." };
    if (kind === "restaurant") {
      const { data: relations, error } = await supabase.from("restaurant_dishes").select("id,description,is_available,sort_order,dishes(id,name,slug)").eq("restaurant_id", parentId).order("sort_order");
      if (error) return { ok: false as const, error: actionError(error, "No se pudo cargar el menú.") };
      const ids = (relations ?? []).map((row) => row.id);
      const prices = ids.length ? await supabase.from("restaurant_dish_prices").select("id,restaurant_dish_id,amount,currency,observed_at,unit,source_label,source_url,status,published_at,withdrawn_at").in("restaurant_dish_id", ids).order("recorded_at", { ascending: false }) : { data: [], error: null };
      return { ok: true as const, relations: relations ?? [], prices: prices.data ?? [], units: [] };
    }
    const [relations, units] = await Promise.all([
      supabase.from("market_products").select("id,availability,products(id,name,slug)").eq("market_id", parentId).order("created_at", { ascending: false }),
      supabase.from("market_sale_units").select("code,display_name,is_active").eq("is_active", true).order("sort_order"),
    ]);
    if (relations.error || units.error) return { ok: false as const, error: "No se pudieron cargar los productos del mercado." };
    const ids = (relations.data ?? []).map((row) => row.id);
    const prices = ids.length ? await supabase.from("market_product_prices").select("id,market_product_id,amount,currency,observed_at,sale_quantity,sale_unit,source_label,source_url,status,published_at,withdrawn_at").in("market_product_id", ids).order("recorded_at", { ascending: false }) : { data: [], error: null };
    return { ok: true as const, relations: relations.data ?? [], prices: prices.data ?? [], units: units.data ?? [] };
  } catch (error) { return { ok: false as const, error: actionError(error, "No se pudieron cargar las relaciones.") }; }
}

export async function saveCatalogAssociation(input: { kind: "restaurant" | "market"; parentId: string; name: string; description?: string; available: boolean; amount?: number | null; currency?: string; observedAt?: string; unit?: string; saleQuantity?: number | null; sourceLabel?: string; sourceUrl?: string }) {
  try {
    const { supabase, user } = await requireAdmin();
    if (!UUID.test(input.parentId)) return { ok: false, error: "Contenido principal no válido." };
    const name = input.name.trim(); const slug = normalizedSlug(name);
    if (!name || !slug) return { ok: false, error: "Ingresá el nombre del plato o producto." };
    if (input.sourceUrl?.trim() && !isValidHttpsUrl(input.sourceUrl)) return { ok: false, error: "La URL de la fuente debe usar HTTPS." };
    let relationId: string;
    if (input.kind === "restaurant") {
      let { data: dish } = await supabase.from("dishes").select("id").eq("slug", slug).maybeSingle();
      if (!dish) {
        const created = await supabase.from("dishes").insert({ name, slug, description: input.description?.trim() || null, status: "draft" }).select("id").maybeSingle();
        if (created.error || !created.data) return { ok: false, error: actionError(created.error, "No se pudo crear el plato.") };
        dish = created.data;
      }
      const { data: relation, error } = await supabase.from("restaurant_dishes").upsert({ restaurant_id: input.parentId, dish_id: dish.id, description: input.description?.trim() || null, is_available: input.available }, { onConflict: "restaurant_id,dish_id" }).select("id").single();
      if (error || !relation) return { ok: false, error: actionError(error, "No se pudo asociar el plato al restaurante.") };
      relationId = relation.id;
    } else {
      let { data: product } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
      if (!product) {
        const created = await supabase.from("products").insert({ name, slug, description: input.description?.trim() || null }).select("id").maybeSingle();
        if (created.error || !created.data) return { ok: false, error: actionError(created.error, "No se pudo crear el producto.") };
        product = created.data;
      }
      const { data: relation, error } = await supabase.from("market_products").upsert({ market_id: input.parentId, product_id: product.id, availability: input.available }, { onConflict: "market_id,product_id" }).select("id").single();
      if (error || !relation) return { ok: false, error: actionError(error, "No se pudo asociar el producto al mercado.") };
      relationId = relation.id;
    }
    if (input.amount !== null && input.amount !== undefined) {
      if (!Number.isFinite(input.amount) || input.amount < 0) return { ok: false, error: "El precio debe ser un número no negativo." };
      if (!input.observedAt) return { ok: false, error: "Indicá la fecha de observación del precio." };
      if (input.kind === "restaurant") {
        const { error } = await supabase.from("restaurant_dish_prices").insert({ restaurant_dish_id: relationId, amount: input.amount, currency: input.currency || "UYU", observed_at: input.observedAt, unit: input.unit?.trim() || null, source_label: input.sourceLabel?.trim() || null, source_url: input.sourceUrl?.trim() || null, recorded_by: user.id, status: "draft" });
        if (error) return { ok: true, warning: actionError(error, "El plato quedó asociado, pero no se pudo registrar el precio borrador.") };
      } else {
        if (!input.saleQuantity || input.saleQuantity <= 0 || !input.unit) return { ok: true, warning: "El producto quedó asociado. Para registrar el precio indicá cantidad y unidad de venta activa." };
        const { error } = await supabase.from("market_product_prices").insert({ market_product_id: relationId, amount: input.amount, currency: input.currency || "UYU", observed_at: input.observedAt, sale_quantity: input.saleQuantity, sale_unit: input.unit, source_label: input.sourceLabel?.trim() || null, source_url: input.sourceUrl?.trim() || null, recorded_by: user.id, status: "draft" });
        if (error) return { ok: true, warning: actionError(error, "El producto quedó asociado, pero no se pudo registrar el precio borrador.") };
      }
    }
    await writeAdminAudit(user.id, "associate_catalog_item", input.kind === "restaurant" ? "restaurant_dish" : "market_product", relationId, { parentId: input.parentId, name });
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo guardar el plato o producto.") }; }
}

export async function transitionPrice(kind: "restaurant" | "market", priceId: string, next: "published" | "withdrawn") {
  try {
    const { supabase, user } = await requireAdmin();
    if (!UUID.test(priceId)) return { ok: false, error: "Precio no válido." };
    const table = kind === "restaurant" ? "restaurant_dish_prices" : "market_product_prices";
    const values = next === "published" ? { status: "published" } : { status: "withdrawn", withdrawn_by: user.id };
    const { error } = await supabase.from(table).update(values).eq("id", priceId);
    if (error) return { ok: false, error: actionError(error, "No se pudo cambiar el estado del precio.") };
    await writeAdminAudit(user.id, next === "published" ? "publish_price" : "withdraw_price", kind === "restaurant" ? "restaurant_dish_price" : "market_product_price", priceId);
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) { return { ok: false, error: actionError(error, "No se pudo cambiar el estado del precio.") }; }
}
