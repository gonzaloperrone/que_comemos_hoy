import { RecipeCard } from "@/components/features/recipes/RecipeCard";
import { BrowsePageHeader } from "@/components/features/search/BrowsePageHeader";
import { CategoryFilters } from "@/components/features/search/CategoryFilters";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { EmptyState } from "@/components/ui/EmptyState";
import { recipes } from "@/data/mock/recipes";
import { normalizeSearchValue } from "@/lib/search";

type RecipesPageProps = {
  searchParams: Promise<{ categoria?: string | string[] }>;
};

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  const params = await searchParams;
  const selectedCategory = Array.isArray(params.categoria) ? params.categoria[0] : params.categoria;
  const categories = [...new Set(recipes.map((recipe) => recipe.category))];
  const visibleRecipes = selectedCategory
    ? recipes.filter((recipe) => normalizeSearchValue(recipe.category) === normalizeSearchValue(selectedCategory))
    : recipes;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-10">
      <BrowsePageHeader
        area="Recetas"
        description="Ideas de cocina de demostración, con ingredientes y tiempos orientativos ficticios."
        title="Recetas para inspirarte"
        tone="terracotta"
      />
      <CategoryFilters basePath="/recetas" categories={categories} selected={selectedCategory} />
      <div className="mt-5">
        <DemoNotice>Las recetas, ingredientes y tiempos son ejemplos ficticios. Las fotos son ilustrativas.</DemoNotice>
      </div>
      <section aria-label="Recetas de demostración" className="mt-7">
        {visibleRecipes.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRecipes.map((recipe) => <RecipeCard key={recipe.slug} recipe={recipe} />)}
          </div>
        ) : (
          <EmptyState title="No hay recetas en esta categoría" description="Elegí otra categoría para ver más ideas de muestra." />
        )}
      </section>
    </div>
  );
}
