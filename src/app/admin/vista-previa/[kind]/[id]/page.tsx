import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

const tables = { restaurant: "restaurants", recipe: "recipes", market: "markets" } as const;
const imageTables = { restaurant: "restaurant_images", recipe: "recipe_images", market: "market_images" } as const;

type PreviewIngredient = {
  quantity_value: number | null;
  quantity_text: string | null;
  unit: string | null;
  ingredients: { name: string } | { name: string }[] | null;
};
type PreviewStep = { step_number: number; instruction: string };

export default async function AdminPreviewPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!Object.hasOwn(tables, kind) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const type = kind as keyof typeof tables;
  const supabase = await createClient();
  const { data: item } = await supabase.from(tables[type]).select("*").eq("id", id).maybeSingle();
  if (!item) notFound();
  const [imageResult, categoryResult, stepsResult, ingredientResult, linkResult] = await Promise.all([
    supabase.from(imageTables[type]).select("storage_path,alt_text,is_cover,sort_order,moderation_status").eq(`${type}_id`, id).order("sort_order"),
    supabase.from(`${type}_categories`).select("category_id,is_primary").eq(`${type}_id`, id),
    type === "recipe" ? supabase.from("recipe_steps").select("step_number,instruction").eq("recipe_id", id).order("step_number") : Promise.resolve({ data: [] }),
    type === "recipe" ? supabase.from("recipe_ingredients").select("quantity_value,quantity_text,unit,ingredients(name)").eq("recipe_id", id).order("sort_order") : Promise.resolve({ data: [] }),
    supabase.from("content_links").select("kind,url,label").eq(`${type}_id`, id),
  ]);
  const admin = createAdminServerClient();
  const photos = await Promise.all((imageResult.data ?? []).filter((photo) => photo.moderation_status === "approved").map(async (photo) => {
    const { data } = admin.storage.from("catalog-public").getPublicUrl(photo.storage_path);
    return { ...photo, url: data.publicUrl };
  }));
  const categoryIds = (categoryResult.data ?? []).map((row) => row.category_id);
  const categories = categoryIds.length ? await supabase.from("categories").select("name").in("id", categoryIds) : { data: [] };
  return <main className="mx-auto max-w-4xl space-y-6 py-6"><div className="flex items-center justify-between"><Link className="text-sm font-semibold text-olive hover:underline" href={`/admin/${type === "restaurant" ? "restaurantes" : type === "recipe" ? "recetas" : "mercados"}`}>← Volver al editor</Link><span className="text-xs font-semibold uppercase tracking-wide text-ink/50">Previsualización privada · No publicada</span></div><article className="space-y-5 bg-surface p-5 sm:p-8"><header className="border-b border-border pb-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{type === "restaurant" ? "Restaurante" : type === "recipe" ? "Receta" : "Mercado"} · {item.status}</p><h1 className="mt-2 text-3xl font-semibold text-ink">{item.name}</h1><p className="mt-2 text-sm text-ink/65">{(categories.data ?? []).map((category) => category.name).join(" · ")}</p></header><p className="whitespace-pre-wrap text-base leading-relaxed text-ink/80">{item.description}</p>{photos.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{photos.map((photo) => <div className="overflow-hidden bg-muted" key={photo.storage_path}><div className="aspect-[4/3]" style={{ backgroundImage: `url("${photo.url}")`, backgroundPosition: "center", backgroundSize: "cover" }} /><p className="px-2 py-1 text-xs text-ink/55">{photo.alt_text}</p></div>)}</div>}{type === "recipe" && <><section><h2 className="text-lg font-semibold text-ink">Ingredientes</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/75">{(ingredientResult.data ?? []).map((ingredient, index) => { const row = ingredient as PreviewIngredient; const linkedIngredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients; return <li key={index}>{row.quantity_value ?? row.quantity_text ?? ""} {row.unit ?? ""} {linkedIngredient?.name}</li>; })}</ul></section><section><h2 className="text-lg font-semibold text-ink">Preparación</h2><ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-ink/75">{(stepsResult.data ?? []).map((step) => {
  const row = step as PreviewStep;
  return <li key={row.step_number}>{row.instruction}</li>;
})}</ol></section></>}{(linkResult.data ?? []).map((link) => <a className="inline-flex min-h-10 items-center bg-olive px-3 text-sm font-semibold text-on-brand" href={link.url} key={link.url} rel="noopener noreferrer" target="_blank">{link.label || "Ver contenido externo"} ↗</a>)}</article></main>;
}
