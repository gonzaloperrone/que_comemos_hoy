import { notFound } from "next/navigation";
import { CatalogEditor, type AdminCatalogRow } from "@/components/features/admin/CatalogEditor";
import { ModerationActions, ReportResolution } from "@/components/features/admin/ModerationActions";
import { createClient } from "@/lib/supabase/server";

const sections = {
  restaurantes: { title: "Restaurantes", description: "Administrá fichas, contactos, horarios, categorías y contenido editorial.", kind: "restaurant" as const, table: "restaurants" as const, select: "id,name,slug,description,status,address,neighborhood,city,department,price_level" },
  recetas: { title: "Recetas", description: "Organizá ingredientes, preparación, tiempos, fotografías y enlaces.", kind: "recipe" as const, table: "recipes" as const, select: "id,name,slug,description,status,prep_minutes,cook_minutes,servings,difficulty" },
  mercados: { title: "Mercados", description: "Administrá comercios, ubicación, contactos, horarios y productos.", kind: "market" as const, table: "markets" as const, select: "id,name,slug,description,status,address,neighborhood,city,department" },
} as const;
type Section = keyof typeof sections;

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === "resenas") return <ReviewsPage />;
  if (!(section in sections)) notFound();
  const key = section as Section;
  const content = sections[key];
  const supabase = await createClient();
  const [records, categories] = await Promise.all([
    supabase.from(content.table).select(content.select).order("updated_at", { ascending: false }),
    supabase.from("categories").select("id,name,scope,is_active,sort_order").eq("scope", content.kind).order("sort_order").order("name"),
  ]);
  const entries = (records.data ?? []) as unknown as AdminCatalogRow[];
  return <div className="mx-auto max-w-6xl space-y-5 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Catálogo / Gestión</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{content.title}</h1><p className="mt-1 text-sm text-ink/65">{content.description}</p></div><span className="text-xs text-ink/50">{entries.length} registros</span></header>
    {records.error ? <p className="border-l-4 border-terracotta bg-muted px-4 py-3 text-sm">No pudimos cargar el catálogo. Revisá la sesión y los permisos.</p> : <CatalogEditor categories={categories.data ?? []} entries={entries} kind={content.kind} title={content.title}/>}
  </div>;
}

async function ReviewsPage() {
  const supabase = await createClient();
  const [reviews, reports, restaurants] = await Promise.all([
    supabase.from("reviews").select("id,restaurant_id,rating,body,status,created_at,moderated_at,deleted_at").is("deleted_at", null).order("created_at", { ascending: false }).limit(100),
    supabase.from("review_reports").select("id,review_id,reason,details,status,created_at,resolution").order("created_at", { ascending: false }).limit(100),
    supabase.from("restaurants").select("id,name,slug"),
  ]);
  const restaurantNames = new Map((restaurants.data ?? []).map((row) => [row.id, row.name]));
  const reviewById = new Map((reviews.data ?? []).map((row) => [row.id, row]));
  const pending = (reviews.data ?? []).filter((row) => row.status === "pending");
  const published = (reviews.data ?? []).filter((row) => row.status === "published");
  const reportsPending = (reports.data ?? []).filter((row) => row.status === "pending");
  return <div className="mx-auto max-w-6xl space-y-6 pb-10">
    <header className="border-b border-border pb-4"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Moderación</p><h1 className="mt-1 text-2xl font-semibold text-ink">Reseñas</h1><p className="mt-1 text-sm text-ink/65">Revisá opiniones y denuncias enviadas por usuarios.</p></header>
    {(reviews.error || reports.error) && <p className="border-l-4 border-terracotta bg-muted px-4 py-3 text-sm">No se pudo completar la lectura de reseñas o denuncias.</p>}
    <div className="grid gap-3 sm:grid-cols-3"><Metric label="Pendientes" value={pending.length}/><Metric label="Publicadas" value={published.length}/><Metric label="Denuncias pendientes" value={reportsPending.length}/></div>
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-base font-semibold text-ink">Cola de moderación</h2><span className="text-xs text-ink/50">{pending.length} pendientes</span></div>
      {pending.length ? <div className="divide-y divide-border border-y border-border bg-surface">{pending.map((review) => <article className="grid gap-3 px-3 py-4 lg:grid-cols-[1fr_auto] lg:items-start" key={review.id}><div><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-ink">{restaurantNames.get(review.restaurant_id) ?? "Restaurante"}</strong><span className="text-xs text-ink/50">{new Date(review.created_at).toLocaleString("es-UY")}</span>{review.rating && <span className="text-xs font-semibold text-terracotta">★ {review.rating}/5</span>}</div><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">{review.body || "Sin texto"}</p></div><ModerationActions reviewId={review.id} status={review.status}/></article>)}</div> : <p className="border-y border-border bg-surface px-3 py-5 text-sm text-ink/55">No hay reseñas pendientes.</p>}
    </section>
    <section><h2 className="mb-3 text-base font-semibold text-ink">Denuncias</h2>{reports.data?.length ? <div className="divide-y divide-border border-y border-border bg-surface">{reports.data.map((report) => { const review = reviewById.get(report.review_id); return <article className="grid gap-3 px-3 py-4 lg:grid-cols-[1fr_280px]" key={report.id}><div><p className="text-sm font-semibold text-ink">{report.reason}</p><p className="mt-1 text-xs text-ink/55">{new Date(report.created_at).toLocaleString("es-UY")} · {restaurantNames.get(review?.restaurant_id ?? "") ?? "Reseña"}</p>{report.details && <p className="mt-2 text-sm text-ink/70">{report.details}</p>}<p className="mt-1 text-xs text-ink/50">Estado: {report.status}</p></div><ReportResolution reportId={report.id} status={report.status}/></article>; })}</div> : <p className="border-y border-border bg-surface px-3 py-5 text-sm text-ink/55">No hay denuncias registradas.</p>}</section>
  </div>;
}
function Metric({ label, value }: { label: string; value: number }) { return <div className="border-b border-border bg-surface px-3 py-3"><p className="text-xs text-ink/55">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</p></div>; }
