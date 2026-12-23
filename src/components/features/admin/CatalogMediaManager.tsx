"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import type { CatalogKind } from "@/app/admin/actions";

export type CatalogImage = { id: string; storage_path: string; alt_text: string; origin_type: string; source_url?: string | null; credit?: string | null; rights_reference?: string | null; moderation_status: "pending" | "approved" | "rejected"; is_cover: boolean; sort_order: number; url: string | null };

export function CatalogMediaManager({ contentId, kind, images, onChange }: { contentId: string; kind: CatalogKind; images: CatalogImage[]; onChange: (images: CatalogImage[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [altText, setAltText] = useState("");
  const [originType, setOriginType] = useState("own");
  const [rightsReference, setRightsReference] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [credit, setCredit] = useState("");
  const [ratio, setRatio] = useState<"4:3" | "1:1">("4:3");
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  async function uploadFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    if (!altText.trim()) { showToast("Ingresá un texto alternativo antes de subir las fotografías.", "error"); return; }
    if (originType !== "own" && !rightsReference.trim()) { showToast("La fotografía requiere referencia de derechos.", "error"); return; }
    setBusy(true);
    try {
      const next = [...images];
      for (const original of files) {
        const cropped = await cropImage(original, ratio);
        const form = new FormData();
        form.set("file", cropped);
        form.set("kind", kind);
        form.set("contentId", contentId);
        form.set("altText", altText.trim());
        form.set("originType", originType);
        form.set("rightsReference", rightsReference.trim());
        form.set("sourceUrl", sourceUrl.trim());
        form.set("credit", credit.trim());
        const response = await fetch("/api/admin/catalog-images", { method: "POST", body: form });
        const payload = await response.json() as { image?: CatalogImage; error?: string };
        if (!response.ok || !payload.image) throw new Error(payload.error ?? "No se pudo subir la fotografía.");
        next.push(payload.image);
      }
      onChange(next.sort((a, b) => a.sort_order - b.sort_order));
      showToast(`${files.length} fotografía(s) cargada(s) en revisión.`, "success");
      setAltText(""); setSourceUrl(""); setCredit(""); setRightsReference("");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron cargar las fotografías.", "error");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function mutate(image: CatalogImage, action: "approve" | "cover" | "up" | "down" | "delete") {
    if (busy) return;
    if (action === "delete" && !window.confirm("¿Eliminar permanentemente esta fotografía?")) return;
    setBusy(true);
    try {
      if (action === "delete") {
        const response = await fetch(`/api/admin/catalog-images/${image.id}?kind=${kind}`, { method: "DELETE" });
        const payload = await response.json() as { error?: string; warning?: string; cleanupPending?: boolean };
        if (!response.ok) throw new Error(payload.error ?? "No se pudo eliminar.");
        onChange(images.filter((item) => item.id !== image.id));
        if (payload.warning) showToast(payload.warning, "info");
      } else if (action === "up" || action === "down") {
        const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);
        const index = sorted.findIndex((item) => item.id === image.id);
        const otherIndex = index + (action === "up" ? -1 : 1);
        if (otherIndex < 0 || otherIndex >= sorted.length) return;
        const current = sorted[index]; const other = sorted[otherIndex];
        const first = await patchImage(current.id, { action: "reorder", sortOrder: other.sort_order });
        const second = await patchImage(other.id, { action: "reorder", sortOrder: current.sort_order });
        if (!first || !second) throw new Error("No se pudo cambiar el orden de la galería.");
        onChange(sorted.map((item) => item.id === current.id ? { ...item, sort_order: other.sort_order } : item.id === other.id ? { ...item, sort_order: current.sort_order } : item));
      } else {
        const response = await fetch(`/api/admin/catalog-images/${image.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, action }) });
        const payload = await response.json() as { error?: string; warning?: string; url?: string };
        if (!response.ok) throw new Error(payload.error ?? "No se pudo actualizar la fotografía.");
        if (payload.warning) showToast(payload.warning, "info");
        if (action === "cover") onChange(images.map((item) => ({ ...item, is_cover: item.id === image.id })));
        if (action === "approve") onChange(images.map((item) => item.id === image.id ? { ...item, moderation_status: "approved", url: payload.url ?? item.url } : item));
      }
      if (action === "approve") showToast("Fotografía aprobada y movida al catálogo público.", "success");
      if (action === "cover") showToast("Portada actualizada.", "success");
      if (action === "delete") showToast("Fotografía eliminada.", "success");
    } catch (error) { showToast(error instanceof Error ? error.message : "No se pudo actualizar la galería.", "error"); }
    finally { setBusy(false); }
  }

  async function patchImage(id: string, body: { action: string; sortOrder: number }) {
    const response = await fetch(`/api/admin/catalog-images/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, ...body }) });
    return response.ok;
  }

  return <div className="space-y-4">
    <div className="grid gap-3 border border-border bg-surface p-3 sm:grid-cols-2">
      <label className="block text-xs font-medium text-ink">Texto alternativo *<input className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setAltText(event.target.value)} placeholder="Describí lo que muestra la foto" value={altText}/></label>
      <label className="block text-xs font-medium text-ink">Procedencia<select className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setOriginType(event.target.value)} value={originType}><option value="own">Propia</option><option value="licensed">Licenciada</option><option value="other">Otra procedencia</option></select></label>
      {originType !== "own" && <label className="block text-xs font-medium text-ink sm:col-span-2">Referencia de derechos *<input className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setRightsReference(event.target.value)} placeholder="Contrato, licencia o permiso" value={rightsReference}/></label>}
      <label className="block text-xs font-medium text-ink">Fuente de la fotografía (opcional)<input className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://…" value={sourceUrl}/></label>
      <label className="block text-xs font-medium text-ink">Crédito (opcional)<input className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setCredit(event.target.value)} placeholder="Autor / fotógrafo" value={credit}/></label>
      <label className="block text-xs font-medium text-ink">Recorte automático<select className="mt-1 min-h-10 w-full border border-border bg-cream px-3 text-sm" onChange={(event) => setRatio(event.target.value as "4:3" | "1:1")} value={ratio}><option value="4:3">Horizontal 4:3</option><option value="1:1">Cuadrado 1:1</option></select></label>
      <label className="flex items-end"><span className="block w-full"><span className="sr-only">Seleccionar fotografías</span><input accept="image/jpeg,image/png,image/webp" className="block min-h-10 w-full text-xs text-ink file:mr-2 file:min-h-10 file:border-0 file:bg-olive file:px-3 file:text-xs file:font-semibold file:text-on-brand" disabled={busy || !altText.trim() || (originType !== "own" && !rightsReference.trim())} multiple onChange={uploadFiles} ref={inputRef} type="file"/></span></label>
    </div>
    <div className="flex items-center justify-between gap-3"><p className="text-xs text-ink/55">{images.length} fotografías · Máximo definido por configuración del servidor.</p>{busy && <span className="text-xs text-ink/60">Procesando…</span>}</div>
    {images.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[...images].sort((a, b) => a.sort_order - b.sort_order).map((image, index) => <article className="border border-border bg-surface" key={image.id}><div className="relative aspect-[4/3] bg-muted">{image.url ? <Image alt={image.alt_text} className="object-cover" fill sizes="(max-width: 640px) 100vw, 33vw" unoptimized src={image.url}/> : <div className="grid h-full place-items-center text-xs text-ink/50">Vista previa no disponible</div>}<span className="absolute left-2 top-2 bg-surface px-2 py-1 text-[10px] font-semibold text-ink">{image.is_cover ? "PORTADA" : image.moderation_status === "pending" ? "PENDIENTE" : image.moderation_status === "approved" ? "APROBADA" : "RECHAZADA"}</span></div><div className="space-y-2 p-3"><p className="line-clamp-2 text-xs text-ink/65">{image.alt_text}</p><div className="flex flex-wrap gap-1.5">{image.moderation_status === "pending" && <button className="min-h-8 bg-olive px-2.5 text-xs font-semibold text-on-brand" disabled={busy} onClick={() => mutate(image, "approve")} type="button">Aprobar</button>}{image.moderation_status === "approved" && <button className="min-h-8 border border-border px-2.5 text-xs font-semibold text-ink" disabled={busy || image.is_cover} onClick={() => mutate(image, "cover")} type="button">{image.is_cover ? "Es portada" : "Elegir portada"}</button>}<button aria-label="Mover fotografía arriba" className="h-8 w-8 border border-border text-xs" disabled={busy || index === 0} onClick={() => mutate(image, "up")} type="button">↑</button><button aria-label="Mover fotografía abajo" className="h-8 w-8 border border-border text-xs" disabled={busy || index === images.length - 1} onClick={() => mutate(image, "down")} type="button">↓</button><button className="min-h-8 px-2 text-xs text-terracotta" disabled={busy} onClick={() => mutate(image, "delete")} type="button">Eliminar</button></div></div></article>)}</div> : <p className="border border-dashed border-border px-4 py-6 text-center text-sm text-ink/55">Todavía no hay fotografías cargadas.</p>}
    <p className="text-xs leading-relaxed text-ink/55">Las fotografías nuevas quedan en revisión temporal. Aprobá cada imagen para moverla al catálogo público y luego seleccioná la portada. Las cargas permanecen bloqueadas hasta aplicar la migración de límites de Storage en Dev.</p>
  </div>;
}

async function cropImage(file: File, ratio: "4:3" | "1:1") {
  const bitmap = await createImageBitmap(file);
  const targetRatio = ratio === "4:3" ? 4 / 3 : 1;
  let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
  if (bitmap.width / bitmap.height > targetRatio) { sw = bitmap.height * targetRatio; sx = (bitmap.width - sw) / 2; }
  else { sh = bitmap.width / targetRatio; sy = (bitmap.height - sh) / 2; }
  const scale = Math.min(1, 1800 / Math.max(sw, sh));
  const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(sw * scale)); canvas.height = Math.max(1, Math.round(sh * scale));
  const context = canvas.getContext("2d"); if (!context) throw new Error("No se pudo procesar la fotografía en este navegador.");
  context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("No se pudo preparar la fotografía.")), "image/webp", 0.86));
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
}
