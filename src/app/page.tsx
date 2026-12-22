import Link from "next/link";
import { CategoryCard } from "@/components/features/categories/CategoryCard";
import { RestaurantCard } from "@/components/features/restaurants/RestaurantCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { featuredRestaurants, homeCategories, homeImages, recommendedRestaurants } from "@/data/mock/home";

export default function Home() {
  return (
    <div className="overflow-hidden pb-14 sm:pb-20">
      <section aria-labelledby="home-heading" className="mx-auto max-w-6xl px-4 pt-5 sm:px-8 sm:pt-8 lg:px-10">
        <div className="grid overflow-hidden rounded-[2rem] bg-olive text-on-brand md:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center px-6 py-8 sm:px-9 sm:py-11 lg:px-12 lg:py-14">
            <span className="mb-4 inline-flex w-fit rounded-full border border-surface/25 bg-surface/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-on-brand">
              Una guía para comer rico en Uruguay
            </span>
            <h1 className="max-w-xl text-balance font-sans text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl lg:text-5xl" id="home-heading">
              ¿Qué tenés ganas de comer hoy?
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-on-brand/90 sm:mt-4 sm:text-base">
              Encontrá un lugar para tu próximo antojo, desde un café tranquilo hasta una buena pizza para compartir.
            </p>

            <form action="/buscar" className="mt-6 rounded-2xl bg-surface p-2 shadow-lg shadow-ink/10 sm:mt-7 sm:flex sm:items-center">
              <label className="sr-only" htmlFor="home-search">Buscá un restaurante o plato</label>
              <input
                autoComplete="off"
                className="min-h-12 w-full rounded-xl bg-transparent px-3 text-base text-ink outline-none placeholder:text-ink/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta sm:flex-1"
                id="home-search"
                name="q"
                placeholder="Restaurante, plato o antojo..."
                type="search"
              />
              <button
                className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-terracotta px-5 font-bold text-on-brand transition-colors hover:bg-olive focus-visible:outline-surface sm:mt-0 sm:w-auto"
                type="submit"
              >
                <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                  <path d="m16 16 4.5 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                </svg>
                Buscar
              </button>
            </form>
            <p className="mt-3 text-xs text-on-brand/75">La búsqueda recorre restaurantes, recetas y mercados con datos de muestra.</p>
          </div>

          <div className="relative mx-3 mb-3 aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-sage md:m-3 md:min-h-[25rem] md:aspect-auto lg:m-4 lg:ml-0">
            <ImageWithFallback
              alt={`${homeImages.pasta.alt}. Fotografía ilustrativa de Unsplash.`}
              className="object-cover"
              fill
              preload
              quality={75}
              sizes="(max-width: 767px) 92vw, (max-width: 1023px) 45vw, 520px"
              src={homeImages.pasta.src}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/65 to-transparent px-5 pb-5 pt-12 sm:px-6 sm:pb-6">
              <span className="rounded-full bg-surface/95 px-3 py-1.5 text-xs font-bold text-olive">Ideas para hoy</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="mx-auto mt-12 max-w-6xl px-5 sm:mt-16 sm:px-8 lg:px-10">
        <SectionHeading
          description="Elegí por dónde arrancar y encontrá algo rico para disfrutar."
          id="categories-heading"
          title="¿Qué se te antoja?"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {homeCategories.map((category) => (
            <CategoryCard key={category.slug} {...category} />
          ))}
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="mx-auto mt-14 max-w-6xl px-5 sm:mt-20 sm:px-8 lg:px-10">
        <SectionHeading
          description="Lugares y platos de muestra para mostrarte cómo se verá el catálogo."
          href="/restaurantes"
          id="featured-heading"
          linkLabel="Explorá lugares"
          title="Restaurantes destacados"
        />
        <p className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink/70">
          Los nombres, calificaciones y zonas son ficticios; las fotos muestran platos ilustrativos y no identifican a esos lugares.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {featuredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.slug} restaurant={restaurant} />
          ))}
        </div>
      </section>

      <section aria-labelledby="recommended-heading" className="mx-auto mt-14 max-w-6xl px-5 sm:mt-20 sm:px-8 lg:px-10">
        <div className="rounded-[2rem] border border-terracotta/25 border-t-4 bg-muted p-4 sm:p-7 lg:p-8">
          <SectionHeading
            description="Una selección editorial de muestra para descubrir con calma."
            id="recommended-heading"
            title="Recomendados por Qué comemos hoy"
            tone="terracotta"
          />
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {recommendedRestaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.slug} recommended restaurant={restaurant} />
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink/65">
            Estas recomendaciones son de demostración. No representan visitas ni reseñas verificadas.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-5 sm:mt-20 sm:px-8 lg:px-10" aria-labelledby="home-cta-heading">
        <div className="flex flex-col gap-5 rounded-3xl border border-terracotta/20 bg-surface px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-8">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-olive sm:text-2xl" id="home-cta-heading">
              Siempre hay algo rico por descubrir
            </h2>
            <p className="mt-2 text-sm text-ink/70 sm:text-base">Seguí explorando ideas para tu próxima salida.</p>
          </div>
          <Link className="inline-flex min-h-12 w-fit items-center justify-center rounded-xl bg-olive px-5 font-bold text-on-brand transition-colors hover:bg-sage" href="/restaurantes">
            Explorá lugares <span aria-hidden="true" className="ml-2">→</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
