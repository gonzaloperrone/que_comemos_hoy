"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";

export function StorageCleanupButton({ pendingCount }: { pendingCount: number }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  async function processQueue() {
    if (busy || pendingCount === 0) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/storage-cleanup", { method: "POST" });
      const result = await response.json() as { error?: string; completed?: number; failed?: number; processed?: number };
      if (!response.ok) throw new Error(result.error ?? "No se pudo procesar la cola.");
      if ((result.failed ?? 0) > 0) showToast(`Se limpiaron ${result.completed ?? 0} archivos. ${result.failed} tareas requieren revisión.`, "info");
      else showToast(`Limpieza completada: ${result.completed ?? 0} archivo(s).`, "success");
      router.refresh();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo procesar la limpieza.", "error");
    } finally { setBusy(false); }
  }

  return <button className="min-h-10 border border-border px-3 text-sm font-semibold text-ink disabled:opacity-50" disabled={busy || pendingCount === 0} onClick={processQueue} type="button">{busy ? "Procesando…" : `Procesar limpieza (${pendingCount})`}</button>;
}
