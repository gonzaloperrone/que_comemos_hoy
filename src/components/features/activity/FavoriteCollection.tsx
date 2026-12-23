"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActivity, type ContentKind } from "./ActivityProvider";
import { FavoriteButton } from "./FavoriteButton";

const tabs: { value: "all" | ContentKind; label: string }[] = [
  { value: "all", label: "Todos" }, { value: "restaurant", label: "Restaurantes" },
  { value: "recipe", label: "Recetas" }, { value: "market", label: "Mercados" },
];
const detailRoute = { restaurant: "/restaurantes", recipe: "/recetas", market: "/mercados" } as const;

export function FavoriteCollection({ basePath = "/favoritos" }: { basePath?: "/favoritos" | "/cuenta" }) {
  const searchParams = useSearchParams();
  const requested = searchParams.get("tipo");
  const active: "all" | ContentKind = requested === "restaurant" || requested === "recipe" || requested === "market" ? requested : "all";
  const { favorites, session, loading, favoritesLoading } = useActivity();
  if (loading) return <p aria-live="polite" className="mt-6 text-sm text-ink/65">Cargando tu cuenta…</p>;
  if (!session) return <section className="mt-6 rounded-3xl border border-terracotta/20 bg-muted p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-wide text-terracotta">Tu colección</p><h2 className="mt-2 text-2xl font-extrabold text-olive">Iniciá sesión para ver tus favoritos</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">Podés explorar el catálogo sin registrarte.</p><div className="mt-4 flex flex-wrap gap-3"><Link className="inline-flex min-h-11 items-center rounded-xl bg-olive px-4 font-bold text-on-brand" href="/login">Iniciar sesión</Link><Link className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 font-bold text-olive" href="/registro">Registrarme</Link></div></section>;

  const saved = favorites.filter((item) => active === "all" || item.kind === active);

  return <>
    <nav aria-label="Filtrar favoritos" className="mt-5 flex gap-2 overflow-x-auto pb-2">{tabs.map((tab) => { const query = new URLSearchParams(); if (basePath === "/cuenta") query.set("seccion", "favoritos"); if (tab.value !== "all") query.set("tipo", tab.value); const qs = query.toString(); const href = qs ? `${basePath}?${qs}` : basePath; return <Link aria-current={active === tab.value ? "page" : undefined} className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-offset-2 ${active === tab.value ? "border-olive bg-olive text-on-brand" : "border-border bg-surface text-ink hover:border-olive"}`} href={href} key={tab.value}>{tab.label}</Link>; })}</nav>
    {favoritesLoading ? <p aria-live="polite" className="mt-4 text-sm text-ink/65">Cargando favoritos…</p> : saved.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{saved.map((item) => <li key={item.id}><article className="relative flex h-[116px] overflow-hidden rounded-xl border border-border/80 bg-surface transition-[box-shadow,border-color] duration-200 hover:border-olive/40 hover:shadow-sm sm:block sm:h-auto sm:rounded-2xl motion-reduce:transition-none"><div className="relative grid aspect-square h-full w-[clamp(100px,30vw,115px)] shrink-0 place-items-center bg-muted sm:aspect-[4/3] sm:h-auto sm:w-full"><span aria-hidden="true" className="text-3xl text-terracotta/70 sm:text-5xl">{item.kind === "restaurant" ? "♨" : item.kind === "recipe" ? "◉" : "⌂"}</span><span className="absolute bottom-1 left-1 text-[0.55rem] font-semibold text-ink/55 sm:bottom-2 sm:left-3 sm:text-[0.65rem]">Imagen no disponible</span></div><div className="min-w-0 flex-1 p-2.5 pr-11 sm:p-4"><Link className="block focus-visible:outline-offset-[-3px]" href={`${detailRoute[item.kind]}/${item.slug}`}><span className="text-[0.62rem] font-bold uppercase tracking-wider text-terracotta">{item.kind === "restaurant" ? "Restaurante" : item.kind === "recipe" ? "Receta" : "Mercado"}</span><h2 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-olive sm:text-lg">{item.name}</h2><span className="mt-1.5 inline-block text-xs font-bold text-terracotta sm:text-sm">Ver contenido →</span></Link></div><div className="absolute right-1 top-1 sm:right-3 sm:top-3"><FavoriteButton compact kind={item.kind} name={item.name} slug={item.slug}/></div></article></li>)}</ul> : <div className="mt-4 rounded-xl border border-border/80 bg-muted/70 p-4"><h2 className="text-lg font-extrabold text-olive">Todavía no hay favoritos acá</h2><p className="mt-1 text-sm text-ink/70">Guardá restaurantes, recetas o mercados publicados con el corazón. Tus favoritos quedan asociados a tu cuenta.</p><Link className="mt-3 inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-surface" href="/">Explorar contenidos</Link></div>}
  </>;
}
