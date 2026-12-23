import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

type CategoryCardProps = {
  name: string;
  slug: string;
  image: { src: string; alt: string };
  className?: string;
};

export function CategoryCard({ name, image, className = "" }: CategoryCardProps) {
  return (
    <Link
      className={`group block overflow-hidden rounded-xl bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-offset-2 motion-reduce:transform-none motion-reduce:transition-none ${className}`}
      href={`/buscar?q=${encodeURIComponent(name)}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <ImageWithFallback
          alt={`${image.alt}. Imagen ilustrativa de la categoría ${name}.`}
          className="object-cover transition-transform duration-200 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none"
          fill
          quality={75}
          sizes="(max-width: 639px) 72vw, (max-width: 1023px) 28vw, 18vw"
          src={image.src}
        />
      </div>
      <span className="flex min-h-11 items-center justify-center px-2 text-center text-sm font-bold text-olive group-hover:text-terracotta sm:text-base">
        {name}
      </span>
    </Link>
  );
}
