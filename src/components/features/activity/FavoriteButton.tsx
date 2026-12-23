"use client";

import { useState } from "react";
import Link from "next/link";
import { useActivity, type ContentKind } from "./ActivityProvider";
import { useToast } from "@/components/ui/ToastProvider";

export function FavoriteButton({ kind, slug, name, compact = false }: { kind: ContentKind; slug: string; name: string; compact?: boolean }) {
  const { favorites, session, loading, toggleFavorite } = useActivity();
  const { showToast } = useToast();
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const saved = favorites.some((item) => item.kind === kind && item.slug === slug);
  return <span className="relative inline-flex">
    <button aria-label={session ? (saved ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`) : `Iniciar sesión para guardar ${name} en favoritos`} aria-pressed={session ? saved : undefined} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-surface/85 text-ink/75 backdrop-blur-sm transition-[color,background-color,transform] duration-150 hover:scale-[1.03] hover:bg-surface active:scale-95 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none ${saved ? "text-terracotta" : "hover:text-terracotta"} ${compact ? "p-2.5" : "px-3 text-sm font-semibold"}`} disabled={loading || favoriteBusy} onClick={async () => {
      if (!session) { setShowAccountPrompt((open) => !open); return; }
      setFavoriteBusy(true);
      try {
        const result = await toggleFavorite({ kind, slug, name });
        if (result === "saved") showToast("Agregado a favoritos", "success");
        else if (result === "removed") showToast("Eliminado de favoritos", "success");
        else if (result === "unavailable") showToast("Este contenido es de demostración y todavía no está disponible para guardar.", "info");
        else showToast("No pudimos actualizar tus favoritos. Intentá nuevamente.", "error");
      } catch {
        showToast("No pudimos actualizar tus favoritos. Intentá nuevamente.", "error");
      } finally {
        setFavoriteBusy(false);
      }
    }} title={session ? (saved ? "Quitar de favoritos" : "Guardar en favoritos") : "Ingresá a tu cuenta para guardar favoritos"} type="button">
      {favoriteBusy ? <span aria-label="Actualizando favorito" className="h-[1.15rem] w-[1.15rem] animate-spin rounded-full border-2 border-current/25 border-t-current motion-reduce:animate-none" role="status" /> : <svg aria-hidden="true" className={`h-[1.15rem] w-[1.15rem] transition-transform duration-150 ${saved ? "scale-105" : ""}`} fill={saved ? "currentColor" : "none"} viewBox="0 0 24 24"><path d="M20.8 8.8c0 5.2-8.8 10.5-8.8 10.5S3.2 14 3.2 8.8A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8.8 2.2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>}
      {!compact && <span>{saved ? "Guardado" : "Guardar"}</span>}
    </button>
    {showAccountPrompt && !session && <span className={`absolute top-full z-30 mt-2 block w-64 rounded-2xl border border-border bg-surface p-3 text-left text-xs font-medium leading-relaxed text-ink shadow-lg ${compact ? "right-0" : "left-0"}`}><span className="block font-bold text-olive">Guardá tus favoritos con una cuenta</span><Link className="mt-2 inline-block font-bold text-terracotta underline underline-offset-2" href="/login">Iniciar sesión</Link><span aria-hidden="true"> · </span><Link className="font-bold text-terracotta underline underline-offset-2" href="/registro">Registrarme</Link></span>}
  </span>;
}
