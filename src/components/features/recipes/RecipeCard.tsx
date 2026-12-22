import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type RecipeCardProps = {
  recipe: {
    slug: string;
    name: string;
    description: string;
    category: string;
    prepTime: string;
    ingredients: readonly string[];
    image: { src: string; alt: string };
  };
};

export function RecipeCard({ recipe }: RecipeCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-terracotta/20 bg-surface shadow-sm shadow-ink/5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-terracotta/45 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
      <div className="absolute right-3 top-3 z-10"><FavoriteButton compact kind="recipe" name={recipe.name} slug={recipe.slug} /></div>
      <Link aria-label={`Ver receta de muestra: ${recipe.name}`} className="block focus-visible:outline-offset-[-3px]" href={`/recetas/${recipe.slug}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-cream">
        <ImageWithFallback
          alt={`${recipe.image.alt}. Foto ilustrativa de una receta de muestra.`}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          fill
          quality={75}
          sizes="(max-width: 639px) 90vw, (max-width: 1023px) 46vw, 31vw"
          src={recipe.image.src}
        />
        <span className="absolute left-3 top-3 rounded-full bg-terracotta/95 px-3 py-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-on-brand shadow-sm">
          Receta demo · foto ilustrativa
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">{recipe.category}</p>
          <span className="rounded-lg bg-terracotta/10 px-2.5 py-1 text-xs font-bold text-terracotta">{recipe.prepTime} · ejemplo</span>
        </div>
        <h2 className="mt-2 text-lg font-extrabold leading-snug text-terracotta sm:text-xl">{recipe.name}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{recipe.description}</p>
        <div className="mt-4 border-t border-border pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-ink/60">Ingredientes de muestra</h3>
          <ul aria-label={`Ingredientes de ${recipe.name}`} className="mt-2 flex flex-wrap gap-1.5">
            {recipe.ingredients.map((ingredient) => (
              <li className="rounded-full border border-border bg-cream px-2.5 py-1 text-xs font-medium text-ink" key={ingredient}>
                {ingredient}
              </li>
            ))}
          </ul>
        </div>
      </div>
      </Link>
    </article>
  );
}
