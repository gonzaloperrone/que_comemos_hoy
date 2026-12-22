import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

type CategoryCardProps = {
  name: string;
  slug: string;
  image: { src: string; alt: string };
};

export function CategoryCard({ name, image }: CategoryCardProps) {
  return (
    <Link
      className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-sm shadow-ink/5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-olive/50 hover:shadow-md focus-visible:outline-offset-2 motion-reduce:transform-none motion-reduce:transition-none"
      href={`/buscar?q=${encodeURIComponent(name)}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream">
        <ImageWithFallback
          alt={`${image.alt}. Imagen ilustrativa de la categoría ${name}.`}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          fill
          quality={75}
          sizes="(max-width: 639px) 42vw, (max-width: 1023px) 22vw, 14vw"
          src={image.src}
        />
      </div>
      <span className="flex min-h-12 items-center justify-center px-2 text-center text-sm font-bold text-olive group-hover:text-terracotta sm:text-base">
        {name}
      </span>
    </Link>
  );
}
