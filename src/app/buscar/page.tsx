import Link from "next/link";
import { MarketCard } from "@/components/features/markets/MarketCard";
import { RecipeCard } from "@/components/features/recipes/RecipeCard";
import { RestaurantCard } from "@/components/features/restaurants/RestaurantCard";
import { SearchBar } from "@/components/features/search/SearchBar";
import { SearchScopeTabs } from "@/components/features/search/SearchScopeTabs";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { searchMockContent, type SearchScope } from "@/lib/search";

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[]; tipo?: string | string[] }>;
};

const scopes: SearchScope[] = ["todos", "restaurantes", "recetas", "mercados"];

function getString(value?: string | string[]) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function searchUrl(query: string, scope: Exclude<SearchScope, "todos">) {
  const params = new URLSearchParams({ q: query, tipo: scope });
  return `/buscar?${params.toString()}`;
}

function SearchEmptyState({ query, activeScope, hasOtherScopeResults }: { query: string; activeScope: SearchScope; hasOtherScopeResults: boolean }) {
  const suggestions = ["pollo", "pastas", "brunch"];

  return (
    <div className="mt-7 rounded-3xl border border-border bg-muted px-5 py-8 text-center shadow-sm shadow-ink/5 sm:px-8 sm:py-10">
      <span aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-xl text-terracotta">⌕</span>
      <h2 className="mt-4 text-xl font-extrabold text-olive">
        {query && activeScope !== "todos" && hasOtherScopeResults ? `No hay coincidencias en ${activeScope}` : query ? "Todavía no encontramos coincidencias" : "¿Qué te gustaría encontrar?"}
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink/70">
        {query && activeScope !== "todos" && hasOtherScopeResults
          ? `“${query}” no aparece en ${activeScope}. Podés revisar los resultados de las otras áreas.`
          : query
            ? `No hay resultados de muestra para “${query}”. Probá con otro ingrediente, plato o categoría.`
            : "Buscá por nombre, plato, ingrediente o producto en restaurantes, recetas y mercados."}
      </p>
      {activeScope !== "todos" && hasOtherScopeResults && <Link className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-olive px-4 text-sm font-bold text-on-brand transition-colors hover:bg-sage focus-visible:outline-offset-2" href={`/buscar?q=${encodeURIComponent(query)}`}>Ver resultados en todas las áreas</Link>}
      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-ink/60">Podés probar con</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-2">
        {suggestions.map((suggestion) => (
          <li key={suggestion}>
            <Link
              className="inline-flex min-h-10 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-olive hover:border-olive"
              href={`/buscar?q=${encodeURIComponent(suggestion)}`}
            >
              {suggestion}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = getString(params.q).trim();
  const requestedScope = getString(params.tipo) as SearchScope;
  const activeScope = scopes.includes(requestedScope) ? requestedScope : "todos";
  const results = searchMockContent(query);
  const totalCount = results.restaurants.length + results.recipes.length + results.markets.length;

  const showRestaurants = activeScope === "todos" || activeScope === "restaurantes";
  const showRecipes = activeScope === "todos" || activeScope === "recetas";
  const showMarkets = activeScope === "todos" || activeScope === "mercados";
  const restaurantsToShow = showRestaurants
    ? activeScope === "todos" ? results.restaurants.slice(0, 3) : results.restaurants
    : [];
  const recipesToShow = showRecipes
    ? activeScope === "todos" ? results.recipes.slice(0, 3) : results.recipes
    : [];
  const marketsToShow = showMarkets
    ? activeScope === "todos" ? results.markets.slice(0, 3) : results.markets
    : [];
  const visibleCount = restaurantsToShow.length + recipesToShow.length + marketsToShow.length;
  const activeCount = activeScope === "todos"
    ? totalCount
    : activeScope === "restaurantes"
      ? results.restaurants.length
      : activeScope === "recetas"
        ? results.recipes.length
        : results.markets.length;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-10">
      <header className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">Búsqueda transversal</p>
        <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-olive sm:text-4xl">
          {query ? <>Resultados para “{query}”</> : "Buscá algo rico"}
        </h1>
        {query && (
          <p className="mt-2 text-sm text-ink/70">
            {activeCount === 1 ? "Encontramos 1 coincidencia" : `Encontramos ${activeCount} coincidencias`} {activeScope === "todos" ? "en restaurantes, recetas y mercados." : `en ${activeScope}.`}
          </p>
        )}
        <div className="mt-5">
          <SearchBar initialValue={query} />
        </div>
      </header>

      <div className="mt-6">
        <SearchScopeTabs activeScope={activeScope} query={query} />
      </div>

      <div className="mt-5">
        <DemoNotice>Los resultados se filtran con información ficticia incluida en este prototipo.</DemoNotice>
      </div>

      {visibleCount === 0 ? (
        <SearchEmptyState activeScope={activeScope} hasOtherScopeResults={totalCount > 0} query={query} />
      ) : (
        <div className="mt-8 space-y-10">
          {restaurantsToShow.length > 0 && (
            <section aria-labelledby="restaurant-results-heading">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-olive sm:text-2xl" id="restaurant-results-heading">Restaurantes</h2>
                  <p className="mt-1 text-sm text-ink/65">{results.restaurants.length} coincidencias de muestra</p>
                </div>
                <Link className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-cream" href={searchUrl(query, "restaurantes")}>
                  Ver todos <span aria-hidden="true" className="ml-1">→</span>
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {restaurantsToShow.map((restaurant) => <RestaurantCard key={restaurant.slug} restaurant={restaurant} />)}
              </div>
            </section>
          )}

          {recipesToShow.length > 0 && (
            <section aria-labelledby="recipe-results-heading">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-olive sm:text-2xl" id="recipe-results-heading">Recetas</h2>
                  <p className="mt-1 text-sm text-ink/65">{results.recipes.length} coincidencias de muestra</p>
                </div>
                <Link className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-cream" href={searchUrl(query, "recetas")}>
                  Ver todos <span aria-hidden="true" className="ml-1">→</span>
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recipesToShow.map((recipe) => <RecipeCard key={recipe.slug} recipe={recipe} />)}
              </div>
            </section>
          )}

          {marketsToShow.length > 0 && (
            <section aria-labelledby="market-results-heading">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-olive sm:text-2xl" id="market-results-heading">Mercados</h2>
                  <p className="mt-1 text-sm text-ink/65">{results.markets.length} coincidencias de muestra</p>
                </div>
                <Link className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-cream" href={searchUrl(query, "mercados")}>
                  Ver todos <span aria-hidden="true" className="ml-1">→</span>
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {marketsToShow.map((market) => <MarketCard key={market.slug} market={market} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
