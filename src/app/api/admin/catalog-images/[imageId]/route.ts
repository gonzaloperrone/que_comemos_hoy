import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

export const runtime = "nodejs";
const imageTables = { restaurant: "restaurant_images", recipe: "recipe_images", market: "market_images" } as const;
type ImageKind = keyof typeof imageTables;


function hasTrustedSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

export async function PATCH(request: Request, context: { params: Promise<{ imageId: string }> }) {
  if (!hasTrustedSameOrigin(request)) return Response.json({ error: "Origen de petición no permitido." }, { status: 403 });
  const { imageId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(imageId)) return Response.json({ error: "Fotografía no válida." }, { status: 400 });
  const session = await createClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return Response.json({ error: "Iniciá sesión." }, { status: 401 });
  const { data: role } = await session.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (role?.role !== "admin") return Response.json({ error: "No tenés permisos." }, { status: 403 });
  const body = await request.json() as { kind?: ImageKind; action?: string; sortOrder?: number };
  if (!body.kind || !Object.hasOwn(imageTables, body.kind)) return Response.json({ error: "Tipo de contenido no válido." }, { status: 400 });
  const admin = createAdminServerClient();
  const table = imageTables[body.kind];
  const { data: image, error } = await session.from(table).select("id,storage_path,moderation_status,is_cover,sort_order").eq("id", imageId).maybeSingle();
  if (error || !image) return Response.json({ error: "No se encontró la fotografía." }, { status: 404 });
  const bucket = image.moderation_status === "approved" ? "catalog-public" : "catalog-staging";

  if (body.action === "approve") {
    if (image.moderation_status === "rejected") return Response.json({ error: "Una fotografía rechazada no se puede aprobar. Volvé a cargarla." }, { status: 409 });
    if (bucket === "catalog-staging") {
      const download = await admin.storage.from("catalog-staging").download(image.storage_path);
      if (download.error || !download.data) return Response.json({ error: "No se pudo recuperar la fotografía temporal." }, { status: 500 });
      const arrayBuffer = await download.data.arrayBuffer();
      const copied = await admin.storage.from("catalog-public").upload(image.storage_path, arrayBuffer, { contentType: download.data.type || "image/webp", upsert: false, cacheControl: "3600" });
      if (copied.error) return Response.json({ error: "No se pudo copiar la fotografía al catálogo público." }, { status: 500 });
    }
    const updated = await session.from(table).update({ moderation_status: "approved", moderated_by: user.id, moderated_at: new Date().toISOString() }).eq("id", imageId);
    if (updated.error) {
      if (bucket === "catalog-staging") await admin.storage.from("catalog-public").remove([image.storage_path]);
      return Response.json({ error: "No se pudo aprobar la fotografía." }, { status: 500 });
    }
    if (bucket === "catalog-staging") {
      const removedStage = await admin.storage.from("catalog-staging").remove([image.storage_path]);
      if (removedStage.error) {
        const queued = await admin.rpc("enqueue_catalog_storage_cleanup", { target_actor_id: user.id, target_bucket: "catalog-staging", target_path: image.storage_path, target_reason: "approved_image_staging_cleanup" });
        if (queued.error) return Response.json({ ok: true, cleanupPending: true, warning: "La fotografía fue aprobada, pero no se pudo registrar la limpieza del archivo temporal. Revisá Storage." });
        return Response.json({ ok: true, cleanupPending: true, warning: "La fotografía fue aprobada, pero el archivo temporal quedó en cola de limpieza." });
      }
    }
    const publicUrl = admin.storage.from("catalog-public").getPublicUrl(image.storage_path).data.publicUrl;
    return Response.json({ ok: true, url: publicUrl });
  }

  let parentId: string | null = null;
  if (body.kind === "restaurant") {
    const { data: current, error: currentError } = await session.from("restaurant_images").select("restaurant_id").eq("id", imageId).single();
    if (currentError) return Response.json({ error: "No se pudo verificar el contenido asociado." }, { status: 500 });
    parentId = current.restaurant_id;
  } else if (body.kind === "recipe") {
    const { data: current, error: currentError } = await session.from("recipe_images").select("recipe_id").eq("id", imageId).single();
    if (currentError) return Response.json({ error: "No se pudo verificar el contenido asociado." }, { status: 500 });
    parentId = current.recipe_id;
  } else {
    const { data: current, error: currentError } = await session.from("market_images").select("market_id").eq("id", imageId).single();
    if (currentError) return Response.json({ error: "No se pudo verificar el contenido asociado." }, { status: 500 });
    parentId = current.market_id;
  }
  if (!parentId) return Response.json({ error: "La fotografía no tiene un contenido asociado válido." }, { status: 409 });
  const parentKey = body.kind === "restaurant" ? "restaurant_id" : body.kind === "recipe" ? "recipe_id" : "market_id";

  if (body.action === "cover") {
    if (image.moderation_status !== "approved") return Response.json({ error: "Aprobá la fotografía antes de elegirla como portada." }, { status: 409 });
    const cleared = await session.from(table).update({ is_cover: false }).eq(parentKey, parentId).eq("is_cover", true);
    if (cleared.error) return Response.json({ error: "No se pudo actualizar la portada actual." }, { status: 500 });
    const selected = await session.from(table).update({ is_cover: true }).eq("id", imageId);
    if (selected.error) return Response.json({ error: "No se pudo seleccionar la portada." }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (body.action === "reorder") {
    if (!Number.isInteger(body.sortOrder) || (body.sortOrder ?? -1) < 0) return Response.json({ error: "Orden no válido." }, { status: 400 });
    const { error: updateError } = await session.from(table).update({ sort_order: body.sortOrder }).eq("id", imageId);
    return updateError ? Response.json({ error: "No se pudo reordenar la fotografía." }, { status: 500 }) : Response.json({ ok: true });
  }
  return Response.json({ error: "Acción no reconocida." }, { status: 400 });
}

export async function DELETE(request: Request, context: { params: Promise<{ imageId: string }> }) {
  if (!hasTrustedSameOrigin(request)) return Response.json({ error: "Origen de petición no permitido." }, { status: 403 });
  const { imageId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(imageId)) return Response.json({ error: "Fotografía no válida." }, { status: 400 });
  const session = await createClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return Response.json({ error: "Iniciá sesión." }, { status: 401 });
  const { data: role } = await session.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (role?.role !== "admin") return Response.json({ error: "No tenés permisos." }, { status: 403 });
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") as ImageKind;
  if (!kind || !Object.hasOwn(imageTables, kind)) return Response.json({ error: "Tipo de contenido no válido." }, { status: 400 });
  const admin = createAdminServerClient();
  const table = imageTables[kind];
  const { data: image, error } = await session.from(table).select("storage_path,moderation_status").eq("id", imageId).maybeSingle();
  if (error || !image) return Response.json({ error: "No se encontró la fotografía." }, { status: 404 });
  const bucket = image.moderation_status === "approved" ? "catalog-public" : "catalog-staging";
  // Delete metadata first: the database trigger atomically queues physical cleanup.
  const deleted = await session.from(table).delete().eq("id", imageId);
  if (deleted.error) return Response.json({ error: "No se pudo retirar la referencia de la fotografía." }, { status: 500 });
  const { data: cleanupJob } = await admin.from("storage_cleanup_jobs").select("id,attempts").eq("bucket", bucket).eq("storage_path", image.storage_path).is("completed_at", null).order("queued_at", { ascending: false }).limit(1).maybeSingle();
  const removed = await admin.storage.from(bucket).remove([image.storage_path]);
  if (removed.error) {
    if (cleanupJob) await admin.from("storage_cleanup_jobs").update({ attempts: cleanupJob.attempts + 1, last_error: removed.error.message.slice(0, 500) }).eq("id", cleanupJob.id);
    return Response.json({ ok: true, cleanupPending: true, warning: "La fotografía fue retirada del catálogo, pero su archivo quedó en cola de limpieza." });
  }
  if (cleanupJob) await admin.from("storage_cleanup_jobs").update({ completed_at: new Date().toISOString(), storage_path: null, last_error: null }).eq("id", cleanupJob.id);
  return Response.json({ ok: true });
}
