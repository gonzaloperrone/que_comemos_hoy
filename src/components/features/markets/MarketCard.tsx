import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type MarketCardProps = {
  market: {
    slug: string;
    name: string;
    description: string;
    category: string;
    neighborhood: string;
    products: readonly string[];
    image: { src: string; alt: string };
  };
  distanceLabel?: string;
};

export function MarketCard({ market, distanceLabel }: MarketCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-sage/25 bg-surface shadow-sm shadow-ink/5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-sage/50 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
    <div className="absolute right-3 top-3 z-10"><FavoriteButton compact kind="market" name={market.name} slug={market.slug} /></div>
    <Link aria-label={`Ver ficha del comercio de muestra ${market.name}`} className="block focus-visible:outline-offset-[-3px]" href={`/mercados/${market.slug}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-cream">
        <ImageWithFallback
          alt={`${market.image.alt}. Imagen ilustrativa, no corresponde al comercio de muestra.`}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          fill
          quality={75}
          sizes="(max-width: 639px) 90vw, (max-width: 1023px) 46vw, 31vw"
          src={market.image.src}
        />
        <span className="absolute left-3 top-3 rounded-full bg-sage/95 px-3 py-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-on-brand shadow-sm">
          Comercio demo · foto ilustrativa
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">{market.category}</p>
        <h2 className="mt-2 text-lg font-extrabold leading-snug text-sage sm:text-xl">{market.name}</h2>
        <p className="mt-1 text-sm text-ink/65">{market.neighborhood}{distanceLabel ? ` · A ${distanceLabel}` : ""}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{market.description}</p>
        <div className="mt-4 border-t border-border pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-ink/60">Productos de ejemplo</h3>
          <ul aria-label={`Productos de ${market.name}`} className="mt-2 flex flex-wrap gap-1.5">
            {market.products.map((product) => (
              <li className="rounded-full border border-sage/20 bg-sage/10 px-2.5 py-1 text-xs font-medium text-olive" key={product}>
                {product}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Link>
    </article>
  );
}
