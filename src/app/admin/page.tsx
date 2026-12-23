import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const sections = [
  { key: "restaurants", label: "Restaurantes", href: "/admin/restaurantes" },
  { key: "recipes", label: "Recetas", href: "/admin/recetas" },
  { key: "markets", label: "Mercados", href: "/admin/mercados" },
] as const;

export default async function AdminPage() {
  const supabase = await createClient();
  const [counts, pendingReviews, pendingReports, recent, audit] = await Promise.all([
    Promise.all(sections.flatMap(({ key }) => [
      supabase.from(key).select("id", { count: "exact", head: true }),
      supabase.from(key).select("id", { count: "exact", head: true }).eq("status", "draft"),
      supabase.from(key).select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from(key).select("id", { count: "exact", head: true }).eq("status", "archived"),
    ])),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending").is("deleted_at", null),
    supabase.from("review_reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
    Promise.all(sections.map(({ key }) => supabase.from(key).select("id,name,slug,status,updated_at").order("updated_at", { ascending: false }).limit(5))),
    supabase.from("admin_audit_log").select("id,action,entity_type,entity_id,occurred_at").order("occurred_at", { ascending: false }).limit(6),
  ]);
  const recentRows = recent.flatMap((result, index) => (result.data ?? []).map((row) => ({ ...row, kind: sections[index].label, href: `${sections[index].href}` }))).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, 8);
  const countBySection = sections.map((section, index) => ({
    ...section,
    total: counts[index * 4]?.count ?? 0,
    drafts: counts[index * 4 + 1]?.count ?? 0,
    published: counts[index * 4 + 2]?.count ?? 0,
    archived: counts[index * 4 + 3]?.count ?? 0,
  }));
  const hasError = counts.some((entry) => entry.error) || pendingReviews.error || pendingReports.error || recent.some((entry) => entry.error);

  return <div className="mx-auto max-w-6xl space-y-7 pb-12">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Administración</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Resumen</h1><p className="mt-1 text-sm text-ink/65">Estado del catálogo y tareas pendientes.</p></div>
      <div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-10 items-center rounded-md bg-olive px-3.5 text-sm font-semibold text-on-brand hover:brightness-95" href="/admin/restaurantes">+ Restaurante</Link><Link className="inline-flex min-h-10 items-center rounded-md border border-border px-3.5 text-sm font-semibold text-ink hover:bg-muted" href="/admin/recetas">+ Receta</Link></div>
    </header>

    {hasError && <div className="border-l-4 border-terracotta bg-muted px-4 py-3 text-sm text-ink">No se pudieron consultar algunos indicadores. Revisá la sesión y los permisos.</div>}

    <section aria-label="Indicadores del catálogo" className="grid gap-4 md:grid-cols-3">
      {countBySection.map((item) => <Link className="group border-b border-border bg-surface px-4 py-4 transition-colors hover:bg-muted/60" href={item.href} key={item.key}>
        <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-ink">{item.label}</h2><span className="text-xs text-ink/50">Ver listado →</span></div>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-ink">{item.total}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/60"><span>{item.drafts} borradores</span><span>{item.published} publicados</span><span>{item.archived} archivados</span></div>
      </Link>)}
    </section>

    <section className="grid gap-4 sm:grid-cols-2">
      <Link className="flex items-center justify-between gap-4 border border-border bg-surface p-4 hover:bg-muted/60" href="/admin/resenas"><div><p className="text-sm font-semibold text-ink">Reseñas pendientes</p><p className="mt-1 text-xs text-ink/60">Revisar y moderar opiniones.</p></div><span className="text-2xl font-semibold tabular-nums text-ink">{pendingReviews.count ?? 0}</span></Link>
      <Link className="flex items-center justify-between gap-4 border border-border bg-surface p-4 hover:bg-muted/60" href="/admin/resenas?tab=denuncias"><div><p className="text-sm font-semibold text-ink">Denuncias pendientes</p><p className="mt-1 text-xs text-ink/60">Revisar reportes recibidos.</p></div><span className="text-2xl font-semibold tabular-nums text-ink">{pendingReports.count ?? 0}</span></Link>
    </section>

    <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-ink">Últimos contenidos modificados</h2><span className="text-xs text-ink/50">Datos de Supabase</span></div>
        {recentRows.length ? <div className="divide-y divide-border border-y border-border bg-surface">{recentRows.map((row) => <div className="flex items-center justify-between gap-3 px-3 py-3" key={`${row.kind}-${row.id}`}><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{row.name}</p><p className="mt-0.5 text-xs text-ink/55">{row.kind} · {statusLabel(row.status)}</p></div><Link className="shrink-0 text-xs font-semibold text-olive hover:underline" href={`${row.href}?edit=${row.id}`}>Editar</Link></div>)}</div> : <p className="border-y border-border bg-surface px-3 py-5 text-sm text-ink/60">Todavía no hay contenidos.</p>}
      </div>
      <div><h2 className="mb-3 text-base font-semibold text-ink">Accesos rápidos</h2><div className="divide-y divide-border border-y border-border bg-surface">{[
        ["Biblioteca multimedia", "/admin/biblioteca", "Gestionar fotografías del catálogo"],
        ["Recomendaciones", "/admin/recomendaciones", "Gestionar selecciones editoriales"],
        ["Categorías y catálogos", "/admin/categorias", "Ordenar y mantener opciones"],
        ["Historial de actividad", "/admin/historial", "Consultar cambios administrativos"],
      ].map(([label, href, description]) => <Link className="block px-3 py-3 hover:bg-muted/60" href={href} key={href}><p className="text-sm font-medium text-ink">{label} <span aria-hidden="true">→</span></p><p className="mt-0.5 text-xs text-ink/55">{description}</p></Link>)}</div>
      </div>
    </section>
    <section><h2 className="mb-3 text-base font-semibold text-ink">Actividad reciente</h2>{audit.data?.length ? <div className="divide-y divide-border border-y border-border bg-surface">{audit.data.map((entry) => <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5" key={entry.id}><span className="text-sm text-ink">{auditLabel(entry.action)} <span className="text-ink/50">· {entry.entity_type}</span></span><time className="text-xs text-ink/50">{new Date(entry.occurred_at).toLocaleString("es-UY")}</time></div>)}</div> : <p className="border-y border-border bg-surface px-3 py-4 text-sm text-ink/55">No hay actividad registrada para mostrar.</p>}</section>
  </div>;
}

function statusLabel(status: string) { return status === "draft" ? "Borrador" : status === "published" ? "Publicado" : "Archivado"; }
function auditLabel(action: string) { return action.replaceAll("_", " ").replace(/^./, (value) => value.toUpperCase()); }
