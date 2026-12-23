import Link from "next/link";
import { notFound } from "next/navigation";
import { IngredientChecklist } from "@/components/features/recipes/IngredientChecklist";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";
import { PhotoGallery } from "@/components/features/details/PhotoGallery";
import { markets } from "@/data/mock/markets";
import { recipes } from "@/data/mock/recipes";
import { getMarketsForRecipe } from "@/lib/mock-relations";

type RecipeDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function RecipeDetailPage({ params }: RecipeDetailPageProps) {
  const { slug } = await params;
  const recipe = recipes.find((item) => item.slug === slug);
  if (!recipe) notFound();

  const relatedMarkets = getMarketsForRecipe(recipe);
  const marketProductNames = new Map(markets.map((market) => [market.slug, market.products]));

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
      <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-surface focus-visible:outline-offset-2" href="/recetas">
        <span aria-hidden="true" className="mr-2">←</span> Volver a recetas
      </Link>

      <header className="mt-4 rounded-3xl border border-terracotta/20 bg-surface p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">Receta de demostración · {recipe.category}</p>
        <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-terracotta sm:text-4xl">{recipe.name}</h1>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink/75">{recipe.description} Los pasos, cantidades y tiempos son ejemplos de muestra.</p>
        <div className="mt-4"><FavoriteButton kind="recipe" name={recipe.name} slug={recipe.slug} /></div>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["Preparación", recipe.prepTime], ["Cocción", recipe.cookTime], ["Dificultad", recipe.difficulty], ["Porciones", `${recipe.servings}`]].map(([term, value]) => (
            <div className="rounded-2xl bg-terracotta/5 p-3" key={term}>
              <dt className="text-xs font-bold uppercase tracking-wide text-terracotta">{term}</dt>
              <dd className="mt-1 font-extrabold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="mt-5"><PhotoGallery images={recipe.gallery} label={recipe.name} /></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.2fr]">
        <aside className="space-y-5">
          <section aria-labelledby="ingredients-heading" className="rounded-3xl border border-terracotta/15 bg-surface p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Lista interactiva · demo</p>
            <h2 className="mt-1 text-2xl font-extrabold text-terracotta" id="ingredients-heading">Ingredientes</h2>
            <p className="mt-2 text-sm text-ink/65">Marcá lo que ya tenés o compraste. La lista no se guarda.</p>
            {recipe.ingredientDetails.length > 0 ? <IngredientChecklist ingredients={recipe.ingredientDetails} /> : <p className="mt-4 rounded-xl border border-border bg-muted p-3 text-sm text-ink/70">Ingredientes no disponibles.</p>}
          </section>

          {relatedMarkets.length > 0 && (
            <section aria-labelledby="related-markets-heading" className="rounded-3xl border border-sage/20 bg-sage/5 p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-sage">Productos presentes en los datos mock</p>
              <h2 className="mt-1 text-xl font-extrabold text-sage" id="related-markets-heading">Mercados relacionados</h2>
              <ul className="mt-3 space-y-2">
                {relatedMarkets.map((market) => {
                  const matchingProducts = marketProductNames.get(market.slug)?.filter((product) => recipe.ingredients.some((ingredient) => ingredient.toLocaleLowerCase("es-UY").startsWith(product.toLocaleLowerCase("es-UY")))) ?? [];
                  return (
                    <li key={market.slug}>
                      <Link className="block rounded-xl border border-sage/15 bg-surface p-3 hover:border-sage" href={`/mercados/${market.slug}`}>
                        <span className="font-bold text-olive">{market.name}</span>
                        <span className="mt-1 block text-xs text-ink/65">Coinciden: {matchingProducts.join(", ")} · comercio demo</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>

        <div className="space-y-7">
          <section aria-labelledby="preparation-heading">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Paso a paso · ejemplo</p>
            <h2 className="mt-1 text-2xl font-extrabold text-terracotta" id="preparation-heading">Preparación</h2>
            {recipe.steps.length > 0 ? <ol className="mt-4 space-y-3">
              {recipe.steps.map((step, index) => (
                <li className="flex gap-3 rounded-2xl border border-border bg-surface p-4" key={step}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-terracotta text-sm font-extrabold text-on-terracotta">{index + 1}</span>
                  <p className="pt-1 text-sm leading-relaxed text-ink/80">{step}</p>
                </li>
              ))}
            </ol> : <p className="mt-4 rounded-xl border border-border bg-muted p-4 text-sm text-ink/70">Preparación no disponible.</p>}
          </section>

          <section aria-labelledby="luciana-tips-heading" className="rounded-3xl border border-terracotta/20 bg-cream p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Notas editoriales de muestra</p>
            <h2 className="mt-1 text-xl font-extrabold text-terracotta" id="luciana-tips-heading">Consejos de Luciana</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/80">
              {recipe.lucianaTips.map((tip) => <li className="flex gap-2" key={tip}><span aria-hidden="true" className="font-bold text-terracotta">•</span><span>{tip}</span></li>)}
            </ul>
            <p className="mt-3 text-xs text-ink/60">Consejos escritos para el prototipo; no son una publicación real de Luciana.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
