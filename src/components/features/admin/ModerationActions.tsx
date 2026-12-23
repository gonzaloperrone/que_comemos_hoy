"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { moderateReview, resolveReviewReport } from "@/app/admin/actions";
import { useToast } from "@/components/ui/ToastProvider";

export function ModerationActions({ reviewId, status }: { reviewId: string; status: string }) {
  const [reason, setReason] = useState("");
  const [action, setAction] = useState<"reject" | "withdraw" | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();
  async function run(next: "publish" | "reject" | "withdraw") {
    if (busy) return;
    setBusy(true);
    const result = await moderateReview(reviewId, next, reason);
    setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo moderar la reseña.", "error"); return; }
    showToast(next === "publish" ? "Reseña aprobada." : next === "reject" ? "Reseña rechazada." : "Reseña retirada.", "success");
    setAction(null); setReason(""); router.refresh();
  }
  return <div className="flex flex-wrap gap-2">
    {(status === "pending" || status === "hidden") && <button className="min-h-9 rounded-md bg-olive px-3 text-xs font-semibold text-on-brand disabled:opacity-50" disabled={busy} onClick={() => run("publish")} type="button">Aprobar</button>}
    {(status === "pending" || status === "hidden") && <button className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-ink hover:bg-muted disabled:opacity-50" disabled={busy} onClick={() => setAction("reject")} type="button">Rechazar</button>}
    {status === "published" && <button className="min-h-9 rounded-md border border-terracotta/40 px-3 text-xs font-semibold text-terracotta hover:bg-muted disabled:opacity-50" disabled={busy} onClick={() => setAction("withdraw")} type="button">Ocultar</button>}
    {action && <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4"><section aria-labelledby="moderation-title" aria-modal="true" className="w-full max-w-md bg-surface p-5 shadow-xl" role="dialog"><h3 className="text-lg font-semibold text-ink" id="moderation-title">{action === "reject" ? "Rechazar reseña" : "Ocultar reseña"}</h3><p className="mt-1 text-sm text-ink/65">Ingresá un motivo interno para dejar constancia de la decisión.</p><textarea className="mt-4 min-h-24 w-full border border-border bg-cream p-3 text-sm text-ink outline-none focus:border-olive" onChange={(event) => setReason(event.target.value)} value={reason}/><div className="mt-4 flex justify-end gap-2"><button className="min-h-10 border border-border px-3 text-sm" onClick={() => { setAction(null); setReason(""); }} type="button">Cancelar</button><button className="min-h-10 bg-terracotta px-3 text-sm font-semibold text-white disabled:opacity-50" disabled={busy || reason.trim().length < 3} onClick={() => run(action)} type="button">{busy ? "Procesando…" : "Confirmar"}</button></div></section></div>}
  </div>;
}

export function ReportResolution({ reportId, status }: { reportId: string; status: string }) {
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();
  async function resolve(next: "reviewed" | "dismissed" | "actioned") {
    setBusy(true);
    const result = await resolveReviewReport(reportId, next, resolution);
    setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo resolver la denuncia.", "error"); return; }
    showToast("Denuncia actualizada.", "success"); router.refresh();
  }
  if (status !== "pending") return <span className="text-xs text-ink/50">Resuelta</span>;
  return <div className="space-y-2"><input className="min-h-9 w-full border border-border bg-cream px-2 text-xs" onChange={(event) => setResolution(event.target.value)} placeholder="Resolución / nota interna" value={resolution}/><div className="flex flex-wrap gap-1.5"><button className="min-h-8 border border-border px-2 text-xs" disabled={busy || !resolution.trim()} onClick={() => resolve("dismissed")} type="button">Descartar</button><button className="min-h-8 border border-border px-2 text-xs" disabled={busy || !resolution.trim()} onClick={() => resolve("reviewed")} type="button">Revisada</button><button className="min-h-8 bg-olive px-2 text-xs font-semibold text-on-brand" disabled={busy || !resolution.trim()} onClick={() => resolve("actioned")} type="button">Tomar acción</button></div></div>;
}
