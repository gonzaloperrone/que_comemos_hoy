import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type RestaurantCardProps = {
  restaurant: {
    slug: string;
    name: string;
    category: string;
    neighborhood: string;
    priceLevel: string;
    rating: string;
    image: { src: string; alt: string };
  };
  recommended?: boolean;
  distanceLabel?: string;
};

export function RestaurantCard({ restaurant, recommended = false, distanceLabel }: RestaurantCardProps) {
  return (
      <article className="group relative overflow-hidden rounded-3xl border border-olive/20 bg-surface shadow-sm shadow-ink/5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-olive/45 hover:shadow-md hover:shadow-ink/10 motion-reduce:transform-none motion-reduce:transition-none">
      <div className="absolute right-3 top-3 z-10"><FavoriteButton compact kind="restaurant" name={restaurant.name} slug={restaurant.slug} /></div>
      <Link
        aria-label={`Ver ficha de ${restaurant.name}, ejemplo de ${restaurant.category}`}
        className="block rounded-3xl focus-visible:outline-offset-[-3px]"
        href={`/restaurantes/${restaurant.slug}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-cream">
          <ImageWithFallback
            alt={`${restaurant.image.alt}. Foto ilustrativa de demostración, no corresponde a un restaurante específico.`}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
            fill
            quality={75}
            sizes="(max-width: 639px) 88vw, (max-width: 1023px) 45vw, 30vw"
            src={restaurant.image.src}
          />
          <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-3 py-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-olive shadow-sm">
            Foto ilustrativa · demo
          </span>
          {recommended && (
            <span className="absolute bottom-3 left-3 rounded-full bg-terracotta px-3 py-1.5 text-xs font-bold text-on-brand shadow-sm">
              Recomendación de muestra
            </span>
          )}
        </div>
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
            <p className="inline-flex rounded-full bg-olive/10 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.12em] text-olive">{restaurant.category}</p>
              <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-ink group-hover:text-olive sm:text-xl">
                {restaurant.name} <span className="text-xs font-semibold text-sage">(demo)</span>
              </h3>
            </div>
            <span aria-label={`Calificación de muestra ${restaurant.rating} de 5`} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cream px-2 py-1 text-sm font-bold text-olive">
              <span aria-hidden="true" className="text-terracotta">★</span>
              {restaurant.rating}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink/70">
            <span>{restaurant.neighborhood}</span>
            <span aria-hidden="true" className="text-terracotta">·</span>
            <span>{restaurant.priceLevel} · precio de muestra</span>
            {distanceLabel && <span className="rounded-full bg-olive/10 px-2.5 py-1 text-xs font-bold text-olive">A {distanceLabel}</span>}
          </div>
        </div>
      </Link>
    </article>
  );
}
