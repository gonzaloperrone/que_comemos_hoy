"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { markets } from "@/data/mock/markets";
import { recipes } from "@/data/mock/recipes";
import { restaurants } from "@/data/mock/restaurants";
import { useLocalActivity, type ContentKind } from "./LocalActivityProvider";
import { FavoriteButton } from "./FavoriteButton";

const tabs: { value: "all" | ContentKind; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "restaurant", label: "Restaurantes" },
  { value: "recipe", label: "Recetas" },
  { value: "market", label: "Mercados" },
];

export function FavoriteCollection({ basePath = "/favoritos" }: { basePath?: "/favoritos" | "/cuenta" }) {
  const searchParams = useSearchParams();
  const requested = searchParams.get("tipo");
  const active: "all" | ContentKind = requested === "restaurant" || requested === "recipe" || requested === "market" ? requested : "all";
  const { favorites, session } = useLocalActivity();
  if (!session) return <section className="mt-6 rounded-3xl border border-terracotta/20 bg-muted p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-wide text-terracotta">Tu colección</p><h2 className="mt-2 text-2xl font-extrabold text-olive">Iniciá sesión para ver tus favoritos</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">Los favoritos están disponibles para las cuentas registradas. Podés seguir explorando el catálogo sin registrarte.</p><div className="mt-4 flex flex-wrap gap-3"><Link className="inline-flex min-h-11 items-center rounded-xl bg-olive px-4 font-bold text-on-brand" href="/login">Iniciar sesión</Link><Link className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 font-bold text-olive" href="/registro">Registrarme</Link></div></section>;

  const content = [
    ...restaurants.map((item) => ({ kind: "restaurant" as const, slug: item.slug, name: item.name, detail: `${item.category} · ${item.neighborhood}`, image: item.image.src, href: `/restaurantes/${item.slug}` })),
    ...recipes.map((item) => ({ kind: "recipe" as const, slug: item.slug, name: item.name, detail: `${item.category} · ${item.prepTime}`, image: item.image.src, href: `/recetas/${item.slug}` })),
    ...markets.map((item) => ({ kind: "market" as const, slug: item.slug, name: item.name, detail: `${item.category} · ${item.neighborhood}`, image: item.image.src, href: `/mercados/${item.slug}` })),
  ];
  const saved = content.filter((item) => favorites.some((favorite) => favorite.kind === item.kind && favorite.slug === item.slug) && (active === "all" || item.kind === active));

  return <>
    <nav aria-label="Filtrar favoritos" className="mt-5 flex gap-2 overflow-x-auto pb-2">
      {tabs.map((tab) => {
        const query = new URLSearchParams();
        if (basePath === "/cuenta") query.set("seccion", "favoritos");
        if (tab.value !== "all") query.set("tipo", tab.value);
        const queryString = query.toString();
        const href = queryString ? `${basePath}?${queryString}` : basePath;
        return <Link aria-current={active === tab.value ? "page" : undefined} className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-offset-2 ${active === tab.value ? "border-olive bg-olive text-on-brand" : "border-border bg-surface text-ink hover:border-olive"}`} href={href} key={tab.value}>{tab.label}</Link>;
      })}
    </nav>
    {saved.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{saved.map((item) => <li key={`${item.kind}-${item.slug}`}><article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm shadow-ink/5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-olive/45 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"><div className="relative aspect-[4/3] bg-muted"><ImageWithFallback alt={`${item.name}, imagen ilustrativa de demostración`} className="object-cover" fill sizes="(max-width: 639px) 90vw, 30vw" src={item.image} /><div className="absolute right-3 top-3"><FavoriteButton compact kind={item.kind} name={item.name} slug={item.slug} /></div></div><Link className="block p-4 focus-visible:outline-offset-[-3px]" href={item.href}><span className="text-xs font-bold uppercase tracking-wider text-terracotta">{item.kind === "restaurant" ? "Restaurante" : item.kind === "recipe" ? "Receta" : "Mercado"} · demo</span><h2 className="mt-2 text-lg font-extrabold text-olive">{item.name}</h2><p className="mt-1 text-sm text-ink/70">{item.detail}</p><span className="mt-3 inline-block text-sm font-bold text-terracotta">Ver contenido →</span></Link></article></li>)}</ul> : <div className="mt-4 rounded-2xl border border-border bg-muted p-5"><h2 className="text-lg font-extrabold text-olive">Todavía no hay favoritos acá</h2><p className="mt-1 text-sm text-ink/70">Guardá restaurantes, recetas o mercados con el corazón. Esta colección es propia de tu cuenta de demostración.</p><Link className="mt-3 inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-surface" href="/">Explorar contenidos</Link></div>}
    <p className="mt-3 text-xs text-ink/55">Favoritos de demostración en este navegador; no se sincronizan entre dispositivos.</p>
  </>;
}
