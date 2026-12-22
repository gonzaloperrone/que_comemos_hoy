import { Suspense } from "react";
import { FavoriteCollection } from "@/components/features/activity/FavoriteCollection";

export default function FavoritesPage() {
  return <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-10"><header className="rounded-3xl border border-terracotta/20 bg-surface p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">Tu colección · cuenta de demostración</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-olive sm:text-4xl">Favoritos</h1><p className="mt-3 max-w-2xl text-ink/70">Contenido guardado por el miembro de demostración en este navegador. La colección se separa por el correo ingresado y todavía no se sincroniza entre dispositivos.</p></header><Suspense fallback={<p className="mt-6 text-sm text-ink/65">Cargando favoritos…</p>}><FavoriteCollection /></Suspense></div>;
}
