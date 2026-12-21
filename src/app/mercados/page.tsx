import { LocationAwareListings } from "@/components/features/location/LocationAwareListings";
import { BrowsePageHeader } from "@/components/features/search/BrowsePageHeader";
import { CategoryFilters } from "@/components/features/search/CategoryFilters";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { EmptyState } from "@/components/ui/EmptyState";
import { markets } from "@/data/mock/markets";
import { normalizeSearchValue } from "@/lib/search";

type MarketsPageProps = {
  searchParams: Promise<{ categoria?: string | string[] }>;
};

export default async function MarketsPage({ searchParams }: MarketsPageProps) {
  const params = await searchParams;
  const selectedCategory = Array.isArray(params.categoria) ? params.categoria[0] : params.categoria;
  const categories = [...new Set(markets.map((market) => market.category))];
  const visibleMarkets = selectedCategory
    ? markets.filter((market) => normalizeSearchValue(market.category) === normalizeSearchValue(selectedCategory))
    : markets;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-10">
      <BrowsePageHeader
        area="Mercados"
        description="Encontrá comercios y productos de ejemplo. No se muestran direcciones ni datos de negocios reales."
        title="Mercados y comercios"
        tone="sage"
      />
      <CategoryFilters basePath="/mercados" categories={categories} selected={selectedCategory} />
      <div className="mt-5">
        <DemoNotice>Todos los comercios y productos son ficticios. Las fotos son ilustrativas.</DemoNotice>
      </div>
      <section aria-label="Comercios de demostración" className="mt-7">
        {visibleMarkets.length > 0 ? (
          <LocationAwareListings items={visibleMarkets} kind="markets" />
        ) : (
          <EmptyState title="No hay comercios en esta categoría" description="Probá con otra categoría para ver más comercios de muestra." />
        )}
      </section>
    </div>
  );
}
