import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type RestaurantCardProps = {
  restaurant: { slug: string; name: string; description?: string; category: string; neighborhood: string; priceLevel: string; rating: string; image: { src: string; alt: string } };
  recommended?: boolean;
  distanceLabel?: string;
};

export function RestaurantCard({ restaurant, recommended = false, distanceLabel }: RestaurantCardProps) {
  return <article className="group relative flex h-[120px] overflow-hidden rounded-xl bg-surface transition-colors hover:bg-elevated sm:h-auto sm:block sm:rounded-2xl">
    <Link aria-label={`Ver ficha de ${restaurant.name}, ejemplo de ${restaurant.category}`} className="flex min-w-0 flex-1 rounded-xl focus-visible:outline-offset-[-3px] sm:block sm:rounded-2xl" href={`/restaurantes/${restaurant.slug}`}>
      <div className="relative aspect-square h-full w-[clamp(100px,30vw,115px)] shrink-0 overflow-hidden bg-sand sm:aspect-[4/3] sm:h-auto sm:w-full">
        <ImageWithFallback alt={`${restaurant.image.alt}. Foto ilustrativa de demostración, no corresponde a un restaurante específico.`} className="object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transform-none" fill quality={75} sizes="(max-width: 639px) 115px, (max-width: 1023px) 45vw, 30vw" src={restaurant.image.src}/>
        {recommended && <span className="absolute bottom-1.5 left-1.5 rounded-md bg-terracotta px-1.5 py-0.5 text-[0.65rem] font-bold text-on-terracotta sm:bottom-3 sm:left-3 sm:rounded-lg sm:px-2.5 sm:py-1">Recomendado</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center p-2 pr-11 sm:block sm:p-4 sm:pr-5 lg:p-5">
        <p className="truncate text-xs font-semibold text-olive sm:text-sm">{restaurant.category}<span className="ml-1 font-normal text-ink/55">· ejemplo</span></p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-[1.1rem] text-ink group-hover:text-deep sm:mt-1.5 sm:text-lg sm:leading-snug lg:text-xl">{restaurant.name}</h3>
        {restaurant.description && <p className="mt-0.5 line-clamp-2 text-xs leading-[0.85rem] text-ink/65 sm:mt-2 sm:text-sm sm:leading-relaxed">{restaurant.description}</p>}
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-tight text-ink/65 sm:mt-3 sm:gap-x-2 sm:text-sm"><span className="truncate">{restaurant.neighborhood}</span><span aria-hidden="true">·</span><span>{restaurant.priceLevel}</span><span aria-hidden="true" className="text-terracotta">★</span><span>{restaurant.rating}</span>{distanceLabel && <span className="rounded bg-muted px-1 py-0.5 font-semibold text-ink">{distanceLabel}</span>}</div>
      </div>
    </Link>
    <div className="absolute right-0.5 top-0.5 z-10 sm:right-2 sm:top-2"><FavoriteButton compact kind="restaurant" name={restaurant.name} slug={restaurant.slug}/></div>
  </article>;
}
