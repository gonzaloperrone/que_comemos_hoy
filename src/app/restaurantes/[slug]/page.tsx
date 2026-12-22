import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactLinks } from "@/components/features/details/ContactLinks";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";
import { PhotoGallery } from "@/components/features/details/PhotoGallery";
import { restaurants, type RestaurantMock } from "@/data/mock/restaurants";
import { formatDemoDate, formatDemoPrice } from "@/lib/format-demo";

type RestaurantDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function RestaurantDetailPage({ params }: RestaurantDetailPageProps) {
  const { slug } = await params;
  const restaurant = restaurants.find((item) => item.slug === slug);
  if (!restaurant) notFound();

  const lastUpdatedPrice = restaurant.menu.reduce((latest, dish) => dish.price.updatedAt > latest ? dish.price.updatedAt : latest, "");

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
      <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-olive hover:bg-surface focus-visible:outline-offset-2" href="/restaurantes">
        <span aria-hidden="true" className="mr-2">←</span> Volver a restaurantes
      </Link>

      <header className="mt-4 rounded-3xl border border-olive/20 bg-surface p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-olive/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-olive">{restaurant.category}</span>
          <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-ink/70">{restaurant.neighborhood} · Montevideo · demo</span>
          {restaurant.recommended && <span className="rounded-full bg-terracotta/10 px-3 py-1.5 text-xs font-bold text-terracotta">Recomendado por Qué comemos hoy · demo editorial</span>}
        </div>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-olive">Ficha de restaurante · demostración</p>
            <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight text-olive sm:text-4xl">{restaurant.name}</h1>
            <p className="mt-2 text-sm text-ink/70">★ {restaurant.rating} de 5 · {restaurant.reviewCount} reseñas de muestra · {restaurant.priceLevel} nivel de precio ficticio</p>
          </div>
          <FavoriteButton kind="restaurant" name={restaurant.name} slug={restaurant.slug} />
        </div>
      </header>

      <div className="mt-5"><PhotoGallery images={restaurant.gallery} label={restaurant.name} /></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_0.8fr]">
        <div className="space-y-8">
          <section aria-labelledby="restaurant-description-heading">
            <h2 className="text-2xl font-extrabold text-olive" id="restaurant-description-heading">Sobre el lugar</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-ink/80">{restaurant.description} Este perfil y sus datos son ficticios y se usan solo para mostrar el prototipo.</p>
          </section>

          <section aria-labelledby="menu-heading">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Platos del catálogo</p>
                <h2 className="mt-1 text-2xl font-extrabold text-olive" id="menu-heading">Qué hay para comer</h2>
              </div>
              {lastUpdatedPrice && <span className="text-xs text-ink/60">Precios ficticios · actualizados {formatDemoDate(lastUpdatedPrice)}</span>}
            </div>
            {restaurant.menu.length > 0 ? <ul className="mt-4 space-y-3">
              {restaurant.menu.map((dish) => (
                <li className="rounded-2xl border border-border bg-surface p-4 sm:p-5" key={dish.name}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-extrabold text-ink">{dish.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">{dish.description}</p>
                  <p className="mt-1 text-xs text-ink/60">Precio de muestra · actualizado {formatDemoDate(dish.price.updatedAt)}{"source" in dish.price && dish.price.source ? ` · fuente: ${dish.price.source}` : ""}</p>
                    </div>
                    <span className="shrink-0 rounded-xl bg-cream px-3 py-2 text-sm font-extrabold text-olive">{formatDemoPrice(dish.price)}</span>
                  </div>
                  {"recipeSlug" in dish && <Link className="mt-3 inline-flex min-h-9 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-cream" href={`/recetas/${dish.recipeSlug}`}>Ver receta relacionada <span aria-hidden="true" className="ml-1">→</span></Link>}
                </li>
              ))}
            </ul> : <p className="mt-4 rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70">No hay platos cargados para este perfil.</p>}
          </section>

          <section aria-labelledby="reviews-heading">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Opiniones ficticias</p>
                <h2 className="mt-1 text-2xl font-extrabold text-olive" id="reviews-heading">Reseñas de muestra</h2>
              </div>
              <span className="rounded-lg bg-cream px-3 py-1.5 text-sm font-bold text-olive">★ {restaurant.rating}</span>
            </div>
            <p className="mt-2 text-sm text-ink/65">Se muestran {restaurant.reviews.length} ejemplos de {restaurant.reviewCount} reseñas ficticias. No representan visitas verificadas.</p>
            {restaurant.reviews.length > 0 ? <div className="mt-4 grid gap-3">
              {restaurant.reviews.map((review) => (
                <article className="rounded-2xl border border-border bg-surface p-4" key={`${review.author}-${review.date}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-olive">{review.author}</h3>
                    <span className="text-xs text-ink/60">{formatDemoDate(review.date)} · demo</span>
                  </div>
                  <p className="mt-1 text-sm text-terracotta">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink/75">{review.body}</p>
                </article>
              ))}
            </div> : <p className="mt-4 rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70">Todavía no hay reseñas disponibles.</p>}
          </section>
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <section aria-labelledby="visit-heading" className="rounded-3xl border border-olive/15 bg-olive/5 p-5">
            <h2 className="text-lg font-extrabold text-olive" id="visit-heading">Datos de visita · demo</h2>
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Dirección</h3>
              <p className="mt-1 text-sm text-ink/80">{restaurant.address || "Dirección no disponible"}</p>
            </div>
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Horarios de muestra</h3>
              {restaurant.hours.length > 0 ? <ul className="mt-1 space-y-1 text-sm text-ink/80">{restaurant.hours.map((hour) => <li key={hour}>{hour}</li>)}</ul> : <p className="mt-1 text-sm text-ink/65">Horarios no disponibles.</p>}
            </div>
            <div className="mt-4 border-t border-olive/10 pt-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-sage">Contacto e indicaciones</h3>
              <ContactLinks emptyMessage="No hay enlaces válidos de contacto o indicaciones para este restaurante ficticio." links={(restaurant as RestaurantMock).contact} />
              <p className="mt-3 text-xs leading-relaxed text-ink/60">Los horarios y la dirección son ficticios.</p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
