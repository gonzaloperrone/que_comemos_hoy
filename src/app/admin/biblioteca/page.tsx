import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";
import { StorageCleanupButton } from "@/components/features/admin/StorageCleanupButton";

export default async function AdminMediaLibraryPage() {
  const supabase = await createClient();
  const sources = [
    { kind: "Restaurante", key: "restaurant" as const, table: "restaurant_images", parent: "restaurant_id", contentTable: "restaurants", route: "restaurantes" },
    { kind: "Receta", key: "recipe" as const, table: "recipe_images", parent: "recipe_id", contentTable: "recipes", route: "recetas" },
    { kind: "Mercado", key: "market" as const, table: "market_images", parent: "market_id", contentTable: "markets", route: "mercados" },
  ] as const;
  const results = await Promise.all(sources.map((source) => supabase.from(source.table).select(`id,${source.parent},storage_path,alt_text,origin_type,moderation_status,is_cover,sort_order,created_at`).order("created_at", { ascending: false }).limit(100)));
  const admin = createAdminServerClient();
  const rows = results.flatMap((result, index) => (result.data ?? []).map((item) => {
    const source = sources[index];
    // The selected foreign-key column differs by content type. Normalize it here
    // so the render loop never indexes a union with a dynamic column name.
    const record = item as unknown as Record<string, unknown>;
    const parentId = String(record[source.parent] ?? "");
    return { ...item, kind: source.kind, key: source.key, parent: source.parent, parentId, route: source.route, error: result.error };
  }));
  const images = await Promise.all(rows.map(async (image) => {
    const bucket = image.moderation_status === "approved" ? "catalog-public" : "catalog-staging";
    const url = bucket === "catalog-public"
      ? admin.storage.from(bucket).getPublicUrl(image.storage_path).data.publicUrl
      : (await admin.storage.from(bucket).createSignedUrl(image.storage_path, 600)).data?.signedUrl ?? null;
    const parent = await supabase.from(sources.find((source) => source.key === image.key)!.contentTable).select("name,slug").eq("id", image.parentId).maybeSingle();
    return { ...image, url, parentName: parent.data?.name ?? "Contenido sin nombre", parentSlug: parent.data?.slug ?? "" };
  }));
  const error = results.some((result) => result.error);
  const cleanup = await admin.from("storage_cleanup_jobs").select("id", { count: "exact", head: true }).is("completed_at", null);
  return <div className="mx-auto max-w-6xl space-y-5 pb-10">
    <header className="border-b border-border pb-4"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Recursos</p><h1 className="mt-1 text-2xl font-semibold text-ink">Biblioteca multimedia</h1><p className="mt-1 text-sm text-ink/65">Fotografías del catálogo, su estado de revisión y el contenido al que pertenecen.</p></header>
    {error && <p className="border-l-4 border-terracotta bg-muted px-3 py-2 text-sm">No se pudieron leer todos los registros multimedia.</p>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3"><div className="flex flex-wrap gap-5 text-sm"><span><strong className="text-ink">{images.length}</strong> <span className="text-ink/55">fotografías</span></span><span><strong className="text-ink">{images.filter((item) => item.moderation_status === "pending").length}</strong> <span className="text-ink/55">pendientes</span></span><span><strong className="text-ink">{images.filter((item) => item.moderation_status === "approved").length}</strong> <span className="text-ink/55">aprobadas</span></span><span><strong className="text-ink">{cleanup.count ?? 0}</strong> <span className="text-ink/55">archivos en cola de limpieza</span></span></div><StorageCleanupButton pendingCount={cleanup.count ?? 0}/></div>
    {images.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{images.map((image) => <article className="overflow-hidden border border-border bg-surface" key={`${image.kind}-${image.id}`}><div className="relative aspect-[4/3] bg-muted">{image.url ? <Image alt={image.alt_text} className="object-cover" fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" unoptimized src={image.url}/> : <div className="grid h-full place-items-center text-sm text-ink/50">Vista previa no disponible</div>}<span className="absolute left-2 top-2 bg-surface px-2 py-1 text-[10px] font-semibold text-ink">{image.moderation_status === "pending" ? "PENDIENTE" : image.moderation_status === "approved" ? "APROBADA" : "RECHAZADA"}{image.is_cover ? " · PORTADA" : ""}</span></div><div className="space-y-2 p-3"><p className="line-clamp-2 text-sm font-medium text-ink">{image.alt_text}</p><p className="text-xs text-ink/55">{image.kind} · {image.origin_type === "own" ? "Propia" : image.origin_type === "licensed" ? "Licenciada" : "Otra procedencia"}</p><div className="flex items-center justify-between gap-2 border-t border-border pt-2"><div className="min-w-0"><p className="truncate text-xs font-medium text-ink">{image.parentName}</p><p className="text-[11px] text-ink/50">{new Date(image.created_at).toLocaleDateString("es-UY")}</p></div><Link className="shrink-0 text-xs font-semibold text-olive hover:underline" href={`/admin/${image.route}?edit=${image.parentId}`}>Abrir ficha →</Link></div></div></article>)}</div> : <p className="border-y border-border bg-surface px-3 py-6 text-sm text-ink/55">Todavía no hay fotografías cargadas.</p>}
    <p className="text-xs leading-relaxed text-ink/55">Las fotografías se cargan desde el editor del restaurante, receta o mercado. La carga permanece deshabilitada hasta que se aprueben y configuren los límites de Storage en Dev.</p>
  </div>;
}
