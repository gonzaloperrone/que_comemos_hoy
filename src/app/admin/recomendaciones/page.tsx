import { createClient } from "@/lib/supabase/server";
import { RecommendationManager } from "@/components/features/admin/RecommendationManager";

export default async function AdminRecommendationsPage() {
  const supabase = await createClient();
  const [recommendations, restaurants] = await Promise.all([
    supabase.from("recommendations").select("id,restaurant_id,title,editorial_text,visited_at,published_at,status,updated_at,restaurants(name,slug)").order("updated_at", { ascending: false }).limit(200),
    supabase.from("restaurants").select("id,name,slug,status").order("name"),
  ]);
  return <div className="mx-auto max-w-6xl space-y-5 pb-10">
    <header className="border-b border-border pb-4"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Contenido editorial</p><h1 className="mt-1 text-2xl font-semibold text-ink">Recomendaciones</h1><p className="mt-1 text-sm text-ink/65">Gestioná selecciones editoriales vinculadas a restaurantes publicados.</p></header>
    {(recommendations.error || restaurants.error) && <p className="border-l-4 border-terracotta bg-muted px-3 py-2 text-sm">No se pudieron cargar todos los datos de recomendaciones.</p>}
    <RecommendationManager recommendations={(recommendations.data ?? []) as never[]} restaurants={restaurants.data ?? []}/>
  </div>;
}
