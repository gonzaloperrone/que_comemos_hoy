"use client";

import { useToast } from "@/components/ui/ToastProvider";

export function ModerationActions() {
  const { showToast } = useToast();
  return <div className="mt-4 flex flex-wrap gap-2">{[
    { label: "Aprobar", classes: "bg-olive text-on-brand hover:bg-sage" },
    { label: "Ocultar", classes: "border border-border text-ink/75 hover:bg-muted" },
    { label: "Rechazar", classes: "border border-terracotta/35 text-terracotta hover:bg-muted" },
  ].map((item) => <button className={`min-h-11 rounded-xl px-4 text-sm font-bold transition-colors ${item.classes}`} key={item.label} onClick={() => showToast(`${item.label}: esta acción no se guardó.`, "info")} type="button">{item.label}</button>)}</div>;
}
