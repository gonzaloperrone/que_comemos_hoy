import Link from "next/link";
import { markets } from "@/data/mock/markets";
import { recipes } from "@/data/mock/recipes";
import { restaurants } from "@/data/mock/restaurants";

const quickLinks = [
  { href: "/admin/restaurantes#editor", label: "Agregar restaurante", tone: "bg-olive text-on-brand" },
  { href: "/admin/recetas#editor", label: "Agregar receta", tone: "bg-terracotta text-on-brand" },
  { href: "/admin/mercados#editor", label: "Agregar mercado", tone: "bg-sage text-on-brand" },
];

const metrics = [
  { label: "Restaurantes", value: restaurants.length, detail: "registros de demostración", href: "/admin/restaurantes", color: "text-olive" },
  { label: "Recetas", value: recipes.length, detail: "registros de demostración", href: "/admin/recetas", color: "text-terracotta" },
  { label: "Mercados", value: markets.length, detail: "registros de demostración", href: "/admin/mercados", color: "text-sage" },
];

export default function AdminPage() {
  const latest = [
    ...restaurants.slice(0, 2).map((item) => ({ name: item.name, kind: "Restaurante", href: `/restaurantes/${item.slug}` })),
    ...recipes.slice(0, 2).map((item) => ({ name: item.name, kind: "Receta", href: `/recetas/${item.slug}` })),
    ...markets.slice(0, 2).map((item) => ({ name: item.name, kind: "Mercado", href: `/mercados/${item.slug}` })),
  ];

  return <div className="mx-auto max-w-5xl space-y-6 pb-10">
    <header className="rounded-3xl border border-terracotta/20 bg-muted p-5 sm:p-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-terracotta">Resumen del panel</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-olive sm:text-4xl">¡Hola! ¿Qué vamos a actualizar?</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/75 sm:text-base">Desde acá podés organizar el contenido de la guía. Las acciones son de muestra y no se guardan en una base de datos.</p>
    </header>

    <section aria-label="Resumen de contenidos de demostración" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => <Link className="rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" href={metric.href} key={metric.label}><span className="text-sm font-bold text-ink/70">{metric.label}</span><span className={`mt-2 block text-3xl font-extrabold ${metric.color}`}>{metric.value}</span><span className="mt-1 block text-xs text-ink/60">{metric.detail}</span></Link>)}
      <Link className="rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" href="/admin/resenas"><span className="text-sm font-bold text-ink/70">Reseñas pendientes</span><span className="mt-2 block text-2xl font-extrabold text-terracotta">Sin cola conectada</span><span className="mt-1 block text-xs text-ink/60">El mock no define estados de moderación.</span></Link>
    </section>

    <section aria-labelledby="quick-actions" className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-extrabold uppercase tracking-widest text-terracotta">Atajos</p><h2 className="mt-1 text-xl font-extrabold text-olive" id="quick-actions">Crear contenido</h2></div><span className="text-xs text-ink/60">Abrí un formulario de demostración</span></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">{quickLinks.map((item) => <Link className={`inline-flex min-h-12 items-center justify-center rounded-xl px-4 text-sm font-extrabold transition hover:brightness-95 focus-visible:outline-offset-2 ${item.tone}`} href={item.href} key={item.href}>+ {item.label}</Link>)}</div>
    </section>

    <section aria-labelledby="recent-heading" className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-extrabold uppercase tracking-widest text-terracotta">Catálogo</p><h2 className="mt-1 text-xl font-extrabold text-olive" id="recent-heading">Contenidos disponibles</h2></div><span className="text-xs text-ink/60">Fechas de modificación no disponibles en los mocks</span></div>
      <ul className="mt-4 divide-y divide-border">{latest.map((item) => <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={`${item.kind}-${item.name}`}><div className="min-w-0"><span className="block truncate font-bold text-ink">{item.name}</span><span className="text-xs text-ink/60">{item.kind} · datos de demostración</span></div><Link className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-bold text-terracotta hover:bg-muted" href={item.href}>Ver ficha</Link></li>)}</ul>
    </section>
  </div>;
}
