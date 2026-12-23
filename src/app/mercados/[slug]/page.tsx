import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactLinks } from "@/components/features/details/ContactLinks";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";
import { PhotoGallery } from "@/components/features/details/PhotoGallery";
import { markets, type MarketMock } from "@/data/mock/markets";
import { formatDemoDate, formatDemoPrice } from "@/lib/format-demo";
import { getRecipesForMarket } from "@/lib/mock-relations";

type MarketDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function MarketDetailPage({ params }: MarketDetailPageProps) {
  const { slug } = await params;
  const market = markets.find((item) => item.slug === slug);
  if (!market) notFound();

  const relatedRecipes = getRecipesForMarket(market.products);
  const latestUpdatedPrice = market.productDetails.reduce((latest, product) => product.price.updatedAt > latest ? product.price.updatedAt : latest, "");

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
      <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-sage hover:bg-surface focus-visible:outline-offset-2" href="/mercados">
        <span aria-hidden="true" className="mr-2">←</span> Volver a mercados
      </Link>

      <header className="mt-4 rounded-3xl border border-sage/25 bg-surface p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-sage/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-sage">{market.category}</span>
          <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-ink/70">{market.neighborhood} · Montevideo · demo</span>
          {market.sponsored && <span className="rounded-lg bg-terracotta px-3 py-1.5 text-xs font-bold text-on-terracotta">Contenido patrocinado · demo</span>}
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-sage">Comercio de demostración</p>
        <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight text-sage sm:text-4xl">{market.name}</h1>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink/75">{market.description} Este comercio, sus datos y productos son ficticios.</p>
        <div className="mt-4"><FavoriteButton kind="market" name={market.name} slug={market.slug} /></div>
      </header>

      <div className="mt-5"><PhotoGallery images={market.gallery} label={market.name} /></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.8fr]">
        <div className="space-y-8">
          <section aria-labelledby="market-products-heading">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-sage">Catálogo ficticio</p>
                <h2 className="mt-1 text-2xl font-extrabold text-sage" id="market-products-heading">Productos destacados</h2>
              </div>
              {latestUpdatedPrice && <span className="text-xs text-ink/60">Precios de demostración · actualizados {formatDemoDate(latestUpdatedPrice)}</span>}
            </div>
            {market.productDetails.length > 0 ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {market.productDetails.map((product) => (
                <li className="rounded-2xl border border-sage/20 bg-surface p-4" key={product.name}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-extrabold text-ink">{product.name}</h3>
                    <span className="shrink-0 rounded-xl bg-sage/10 px-3 py-2 text-sm font-extrabold text-sage">{formatDemoPrice(product.price)}</span>
                  </div>
                  <p className="mt-2 text-xs text-ink/60">Precio de muestra · actualizado {formatDemoDate(product.price.updatedAt)}{"source" in product.price && product.price.source ? ` · fuente: ${product.price.source}` : ""}</p>
                </li>
              ))}
            </ul> : <p className="mt-4 rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70">No hay productos cargados para este comercio.</p>}
          </section>

          <section aria-labelledby="promotions-heading" className="rounded-3xl border border-border bg-cream p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-olive" id="promotions-heading">Promociones</h2>
            {market.promotions.length > 0 ? (
              <ul className="mt-3 space-y-2">{market.promotions.map((promotion) => <li className="rounded-xl bg-surface p-3 text-sm text-ink/80" key={promotion}>{promotion}</li>)}</ul>
            ) : (
              <p className="mt-2 text-sm text-ink/70">Este comercio de demostración no tiene promociones de muestra cargadas.</p>
            )}
          </section>

          {relatedRecipes.length > 0 && (
            <section aria-labelledby="related-recipes-heading">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Relación por productos compartidos</p>
              <h2 className="mt-1 text-2xl font-extrabold text-terracotta" id="related-recipes-heading">Recetas que usan estos productos</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {relatedRecipes.map((recipe) => {
                  const matchingProducts = market.products.filter((product) => recipe.ingredients.some((ingredient) => ingredient.toLocaleLowerCase("es-UY").startsWith(product.toLocaleLowerCase("es-UY"))));
                  return (
                    <li key={recipe.slug}>
                      <Link className="block h-full rounded-2xl border border-terracotta/15 bg-surface p-4 hover:border-terracotta" href={`/recetas/${recipe.slug}`}>
                        <span className="font-extrabold text-terracotta">{recipe.name}</span>
                        <span className="mt-1 block text-xs text-ink/65">Productos en común: {matchingProducts.join(", ")}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="h-fit rounded-3xl border border-sage/20 bg-sage/5 p-5 lg:sticky lg:top-6">
          <h2 className="text-lg font-extrabold text-sage">Información del comercio · demo</h2>
          <div className="mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Dirección</h3>
            <p className="mt-1 text-sm text-ink/80">{market.address || "Dirección no disponible"}</p>
          </div>
          <div className="mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Horarios de muestra</h3>
            {market.hours.length > 0 ? <ul className="mt-1 space-y-1 text-sm text-ink/80">{market.hours.map((hour) => <li key={hour}>{hour}</li>)}</ul> : <p className="mt-1 text-sm text-ink/65">Horarios no disponibles.</p>}
          </div>
          <div className="mt-4 border-t border-sage/15 pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Contacto y redes</h3>
            <ContactLinks emptyMessage="No hay enlaces válidos de Instagram, WhatsApp ni indicaciones para este comercio ficticio." links={(market as MarketMock).contact} />
          </div>
          {market.sponsored && <p className="mt-4 rounded-xl bg-terracotta/10 p-3 text-xs font-semibold leading-relaxed text-terracotta">La identificación patrocinada es independiente de cualquier recomendación editorial.</p>}
        </aside>
      </div>
    </div>
  );
}
