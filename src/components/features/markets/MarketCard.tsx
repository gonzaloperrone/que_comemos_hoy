import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type MarketCardProps = { market: { slug: string; name: string; description: string; category: string; neighborhood: string; products: readonly string[]; image: { src: string; alt: string } }; distanceLabel?: string };

export function MarketCard({ market, distanceLabel }: MarketCardProps) {
  return <article className="group relative flex h-[120px] overflow-hidden rounded-xl bg-surface transition-colors hover:bg-elevated sm:h-auto sm:block sm:rounded-2xl">
    <Link aria-label={`Ver ficha del comercio de muestra ${market.name}`} className="flex min-w-0 flex-1 rounded-xl focus-visible:outline-offset-[-3px] sm:block sm:rounded-2xl" href={`/mercados/${market.slug}`}>
      <div className="relative aspect-square h-full w-[clamp(100px,30vw,115px)] shrink-0 overflow-hidden bg-sand sm:aspect-[4/3] sm:h-auto sm:w-full"><ImageWithFallback alt={`${market.image.alt}. Imagen ilustrativa, no corresponde al comercio de muestra.`} className="object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transform-none" fill quality={75} sizes="(max-width: 639px) 115px, (max-width: 1023px) 46vw, 31vw" src={market.image.src}/></div>
      <div className="flex min-w-0 flex-1 flex-col justify-center p-2 pr-11 sm:block sm:p-4 sm:pr-5 lg:p-5">
        <p className="truncate text-xs font-semibold text-sage sm:text-sm">{market.category}<span className="ml-1 font-normal text-ink/55">· ejemplo</span></p>
        <h2 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-[1.1rem] text-ink group-hover:text-deep sm:mt-1.5 sm:text-lg sm:leading-snug lg:text-xl">{market.name}</h2>
        <p className="mt-0.5 truncate text-xs leading-tight text-ink/65 sm:mt-2 sm:text-sm">{market.neighborhood}{distanceLabel ? ` · ${distanceLabel}` : ""}</p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-[0.85rem] text-ink/65 sm:mt-2 sm:text-sm sm:leading-relaxed">{market.description}</p>
        <ul aria-label={`Productos de muestra de ${market.name}`} className="mt-3 hidden flex-wrap gap-1.5 sm:flex">{market.products.slice(0, 2).map((product) => <li className="rounded-lg bg-sand px-2 py-1 text-xs font-medium text-ink/75" key={product}>{product}</li>)}</ul>
      </div>
    </Link>
    <div className="absolute right-0.5 top-0.5 z-10 sm:right-2 sm:top-2"><FavoriteButton compact kind="market" name={market.name} slug={market.slug}/></div>
  </article>;
}
