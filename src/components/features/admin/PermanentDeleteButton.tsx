"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteCatalogItemPermanently, type CatalogKind } from "@/app/admin/actions";
import { useToast } from "@/components/ui/ToastProvider";

export function PermanentDeleteButton({ kind, id, name, slug }: { kind: CatalogKind; id: string; name: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  async function submit() {
    if (busy || confirmation.trim() !== slug) return;
    setBusy(true);
    const result = await deleteCatalogItemPermanently(kind, id);
    setBusy(false);
    if (!result.ok) {
      showToast(result.error ?? "No se pudo eliminar el contenido.", "error");
      return;
    }
    showToast("Contenido eliminado permanentemente.", "success");
    setOpen(false);
    setConfirmation("");
    router.refresh();
  }

  return <>
    <button className="text-xs font-semibold text-terracotta hover:underline" onClick={() => { setConfirmation(""); setOpen(true); }} type="button">Eliminar definitivamente</button>
    {open && <div className="fixed inset-0 z-[90] grid place-items-center bg-black/55 p-4">
      <section aria-labelledby="delete-catalog-title" aria-modal="true" className="w-full max-w-md border border-border bg-surface p-5 shadow-xl" role="dialog">
        <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">Acción irreversible</p>
        <h2 className="mt-1 text-lg font-semibold text-ink" id="delete-catalog-title">Eliminar «{name}»</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">Solo se permite eliminar registros archivados y sin dependencias protegidas. Si tiene favoritos, reseñas, menú, precios o fotografías asociados, la operación será bloqueada. Para conservar el historial, preferí archivar.</p>
        <label className="mt-4 block text-sm font-medium text-ink">Escribí el slug exacto: <span className="font-mono text-xs">{slug}</span>
          <input autoComplete="off" className="mt-1 min-h-11 w-full border border-border bg-surface px-3 text-sm text-ink" onChange={(event) => setConfirmation(event.target.value)} value={confirmation}/>
        </label>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button className="min-h-10 border border-border px-3 text-sm font-medium text-ink" disabled={busy} onClick={() => setOpen(false)} type="button">Cancelar</button>
          <button className="min-h-10 bg-terracotta px-3 text-sm font-semibold text-white disabled:opacity-50" disabled={busy || confirmation.trim() !== slug} onClick={submit} type="button">{busy ? "Eliminando…" : "Eliminar permanentemente"}</button>
        </div>
      </section>
    </div>}
  </>;
}
