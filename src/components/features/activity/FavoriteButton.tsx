"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocalActivity, type ContentKind } from "./LocalActivityProvider";
import { useToast } from "@/components/ui/ToastProvider";

export function FavoriteButton({ kind, slug, name, compact = false }: { kind: ContentKind; slug: string; name: string; compact?: boolean }) {
  const { favorites, session, toggleFavorite } = useLocalActivity();
  const { showToast } = useToast();
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const saved = favorites.some((item) => item.kind === kind && item.slug === slug);
  return (
    <span className="relative inline-flex">
      <button
        aria-label={session ? (saved ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`) : `Iniciar sesión para guardar ${name} en favoritos`}
        aria-pressed={session ? saved : undefined}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface/95 font-bold text-terracotta shadow-sm transition-[background-color,transform] hover:scale-105 hover:bg-muted focus-visible:outline-offset-2 motion-reduce:transform-none ${compact ? "p-2.5" : "px-4 text-sm"}`}
        onClick={() => {
          if (!session) { setShowAccountPrompt((open) => !open); return; }
          toggleFavorite({ kind, slug, name });
          showToast(saved ? "Eliminado de favoritos" : "Agregado a favoritos", "success");
        }}
        title={session ? (saved ? "Quitar de favoritos" : "Guardar en favoritos") : "Ingresá a tu cuenta para guardar favoritos"}
        type="button"
      >
        <span aria-hidden="true" className="text-xl leading-none">{saved ? "♥" : "♡"}</span>
        {session && !compact && <span>{saved ? "Guardado en favoritos" : "Guardar en favoritos"}</span>}
      </button>
      {showAccountPrompt && !session && <span className={`absolute top-full z-30 mt-2 block w-64 rounded-2xl border border-border bg-surface p-3 text-left text-xs font-medium leading-relaxed text-ink shadow-lg ${compact ? "right-0" : "left-0"}`}><span className="block font-bold text-olive">Guardá tus favoritos con una cuenta</span><Link className="mt-2 inline-block font-bold text-terracotta underline underline-offset-2" href="/login">Iniciar sesión</Link><span aria-hidden="true"> · </span><Link className="font-bold text-terracotta underline underline-offset-2" href="/registro">Registrarme</Link></span>}
    </span>
  );
}
