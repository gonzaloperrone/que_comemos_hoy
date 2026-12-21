import { LocationAwareListings } from "@/components/features/location/LocationAwareListings";
import { BrowsePageHeader } from "@/components/features/search/BrowsePageHeader";
import { CategoryFilters } from "@/components/features/search/CategoryFilters";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { EmptyState } from "@/components/ui/EmptyState";
import { restaurants } from "@/data/mock/restaurants";
import { normalizeSearchValue } from "@/lib/search";

type RestaurantsPageProps = {
  searchParams: Promise<{ categoria?: string | string[] }>;
};

export default async function RestaurantsPage({ searchParams }: RestaurantsPageProps) {
  const params = await searchParams;
  const selectedCategory = Array.isArray(params.categoria) ? params.categoria[0] : params.categoria;
  const categories = [...new Set(restaurants.map((restaurant) => restaurant.category))];
  const visibleRestaurants = selectedCategory
    ? restaurants.filter((restaurant) => normalizeSearchValue(restaurant.category) === normalizeSearchValue(selectedCategory))
    : restaurants;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-10">
      <BrowsePageHeader
        area="Restaurantes"
        description="Explorá lugares y platos de muestra. La búsqueda también revisa recetas y mercados."
        title="Restaurantes para descubrir"
        tone="olive"
      />
      <CategoryFilters basePath="/restaurantes" categories={categories} selected={selectedCategory} />
      <div className="mt-5">
        <DemoNotice>Los nombres, zonas, precios y calificaciones son ficticios. Las imágenes son ilustrativas y no identifican a esos comercios.</DemoNotice>
      </div>
      <section aria-label="Resultados de restaurantes" className="mt-7">
        {visibleRestaurants.length > 0 ? (
          <LocationAwareListings items={visibleRestaurants} kind="restaurants" />
        ) : (
          <EmptyState title="No hay restaurantes en esta categoría" description="Probá otra categoría para ver más lugares de demostración." />
        )}
      </section>
    </div>
  );
}
