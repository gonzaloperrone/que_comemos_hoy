"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveRecommendation, setRecommendationStatus } from "@/app/admin/actions";
import { useToast } from "@/components/ui/ToastProvider";

type RestaurantOption = { id: string; name: string; slug: string; status: string };
type RecommendationRow = { id: string; restaurant_id: string; title: string; editorial_text: string; visited_at: string | null; published_at: string | null; status: "draft" | "published" | "withdrawn"; updated_at: string; restaurants?: { name: string; slug: string } | null };

const labels = { draft: "Borrador", published: "Publicado", withdrawn: "Retirado" } as const;

export function RecommendationManager({ recommendations, restaurants }: { recommendations: RecommendationRow[]; restaurants: RestaurantOption[] }) {
  const [editingId, setEditingId] = useState<string | undefined>();
  const [restaurantId, setRestaurantId] = useState("");
  const [title, setTitle] = useState("");
  const [editorialText, setEditorialText] = useState("");
  const [visitedAt, setVisitedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | RecommendationRow["status"]>("all");
  const router = useRouter();
  const { showToast } = useToast();

  const filtered = useMemo(() => recommendations.filter((item) => filter === "all" || item.status === filter), [recommendations, filter]);

  function reset() {
    setEditingId(undefined); setRestaurantId(""); setTitle(""); setEditorialText(""); setVisitedAt("");
  }

  function edit(item: RecommendationRow) {
    setEditingId(item.id); setRestaurantId(item.restaurant_id); setTitle(item.title); setEditorialText(item.editorial_text); setVisitedAt(item.visited_at ?? "");
    document.getElementById("recommendation-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!restaurantId) { showToast("Seleccioná un restaurante.", "error"); return; }
    if (editingId && recommendations.find((item) => item.id === editingId)?.status === "published" && !window.confirm("Al guardar cambios, la recomendación volverá a borrador hasta que la publiques nuevamente. ¿Continuar?")) return;
    setBusy(true);
    const result = await saveRecommendation({ id: editingId, restaurantId, title, editorialText, visitedAt: visitedAt || null });
    setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo guardar.", "error"); return; }
    setEditingId(result.id);
    showToast("Borrador de recomendación guardado.", "success");
    router.refresh();
  }

  async function changeStatus(item: RecommendationRow, status: "published" | "withdrawn" | "draft") {
    const confirmation = status === "published"
      ? `¿Publicar la recomendación «${item.title}»? El restaurante asociado debe estar publicado.`
      : status === "withdrawn" ? `¿Retirar la recomendación «${item.title}»?` : `¿Volver «${item.title}» a borrador?`;
    if (!window.confirm(confirmation)) return;
    setBusy(true);
    const result = await setRecommendationStatus(item.id, status);
    setBusy(false);
    if (!result.ok) { showToast(result.error ?? "No se pudo actualizar.", "error"); return; }
    showToast(status === "published" ? "Recomendación publicada." : status === "withdrawn" ? "Recomendación retirada." : "Recomendación devuelta a borrador.", "success");
    router.refresh();
  }

  return <div className="space-y-8 pb-10">
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-base font-semibold text-ink">Recomendaciones editoriales</h2><p className="mt-1 text-sm text-ink/60">Seleccioná restaurantes y agregá una nota editorial basada en una visita.</p></div>
        <select aria-label="Filtrar recomendaciones" className="min-h-10 border border-border bg-surface px-3 text-sm" onChange={(event) => setFilter(event.target.value as typeof filter)} value={filter}><option value="all">Todos los estados</option><option value="draft">Borradores</option><option value="published">Publicadas</option><option value="withdrawn">Retiradas</option></select>
      </div>
      {filtered.length ? <div className="divide-y divide-border border-y border-border bg-surface">
        {filtered.map((item) => <article className="grid gap-3 px-3 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center" key={item.id}>
          <div className="min-w-0"><p className="text-sm font-semibold text-ink">{item.title}</p><p className="mt-0.5 text-xs text-ink/55">{item.restaurants?.name ?? "Restaurante"} · {labels[item.status]}{item.visited_at ? ` · Visita ${item.visited_at}` : ""}</p><p className="mt-1 line-clamp-2 text-sm text-ink/70">{item.editorial_text}</p></div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold"><button className="text-olive hover:underline" onClick={() => edit(item)} type="button">Editar</button>{item.status !== "published" && <button className="text-olive hover:underline" disabled={busy} onClick={() => changeStatus(item, "published")} type="button">Publicar</button>}{item.status === "published" && <button className="text-terracotta hover:underline" disabled={busy} onClick={() => changeStatus(item, "withdrawn")} type="button">Retirar</button>}{item.status === "withdrawn" && <button className="text-olive hover:underline" disabled={busy} onClick={() => changeStatus(item, "draft")} type="button">Volver a borrador</button>}</div>
        </article>)}
      </div> : <p className="border-y border-border bg-surface px-3 py-5 text-sm text-ink/55">No hay recomendaciones para este filtro.</p>}
    </section>

    <form className="scroll-mt-20 space-y-4 border-t border-border pt-6" id="recommendation-editor" onSubmit={submit}>
      <header><p className="text-xs font-semibold uppercase tracking-wide text-ink/55">Contenido editorial</p><h2 className="mt-1 text-xl font-semibold text-ink">{editingId ? "Editar recomendación" : "Nueva recomendación"}</h2><p className="mt-1 text-sm text-ink/60">Las recomendaciones se publican solamente cuando el restaurante asociado ya está publicado.</p></header>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink sm:col-span-2">Restaurante *<select className="mt-1 min-h-10 w-full border border-border bg-surface px-3 text-sm" onChange={(event) => setRestaurantId(event.target.value)} required value={restaurantId}><option value="">Seleccionar restaurante</option>{restaurants.map((restaurant) => <option key={restaurant.id} value={restaurant.id}>{restaurant.name} · {restaurant.status === "published" ? "Publicado" : "Borrador"}</option>)}</select></label>
        <label className="block text-sm font-medium text-ink sm:col-span-2">Título editorial *<input className="mt-1 min-h-10 w-full border border-border bg-surface px-3 text-sm" maxLength={160} onChange={(event) => setTitle(event.target.value)} required value={title}/></label>
        <label className="block text-sm font-medium text-ink sm:col-span-2">Comentario de la visita *<textarea className="mt-1 min-h-28 w-full border border-border bg-surface px-3 py-2 text-sm" maxLength={3000} onChange={(event) => setEditorialText(event.target.value)} required value={editorialText}/></label>
        <label className="block text-sm font-medium text-ink">Fecha de visita<input className="mt-1 min-h-10 w-full border border-border bg-surface px-3 text-sm" onChange={(event) => setVisitedAt(event.target.value)} type="date" value={visitedAt}/></label>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4"><button className="min-h-10 border border-border px-3 text-sm font-medium text-ink" onClick={reset} type="button">Nueva recomendación</button><button className="min-h-10 bg-olive px-4 text-sm font-semibold text-on-brand disabled:opacity-50" disabled={busy} type="submit">{busy ? "Guardando…" : "Guardar borrador"}</button></div>
    </form>
  </div>;
}
