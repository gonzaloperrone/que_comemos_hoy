import { createClient } from "@/lib/supabase/server";
import { CatalogTaxonomyManager } from "@/components/features/admin/CatalogTaxonomyManager";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const [categories, tags, units] = await Promise.all([
    supabase.from("categories").select("id,scope,name,slug,description,is_active,sort_order").order("scope").order("sort_order").order("name"),
    supabase.from("tags").select("id,name,normalized_slug,is_active").order("name"),
    supabase.from("market_sale_units").select("code,display_name,is_active,sort_order").order("sort_order").order("display_name"),
  ]);
  return <div className="mx-auto max-w-6xl space-y-5 pb-10"><header className="border-b border-border pb-4"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">Configuración del catálogo</p><h1 className="mt-1 text-2xl font-semibold text-ink">Categorías y catálogos auxiliares</h1><p className="mt-1 text-sm text-ink/65">Mantené las opciones que se utilizan al editar restaurantes, recetas y mercados.</p></header>{(categories.error || tags.error || units.error) && <p className="border-l-4 border-terracotta bg-muted px-4 py-3 text-sm">No se pudieron cargar todos los catálogos.</p>}<CatalogTaxonomyManager categories={categories.data ?? []} tags={tags.data ?? []} units={units.data ?? []}/></div>;
}
