import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { FavoriteButton } from "@/components/features/activity/FavoriteButton";

type RecipeCardProps = { recipe: { slug: string; name: string; description: string; category: string; prepTime: string; cookTime?: string; difficulty?: string; ingredients: readonly string[]; image: { src: string; alt: string } } };

export function RecipeCard({ recipe }: RecipeCardProps) {
  return <article className="group relative flex h-[120px] overflow-hidden rounded-xl bg-surface transition-colors hover:bg-elevated sm:h-auto sm:block sm:rounded-2xl motion-reduce:transition-none">
    <Link aria-label={`Ver receta de muestra: ${recipe.name}`} className="flex min-w-0 flex-1 rounded-xl focus-visible:outline-offset-[-3px] sm:block sm:rounded-2xl" href={`/recetas/${recipe.slug}`}>
      <div className="relative aspect-square h-full w-[clamp(100px,30vw,115px)] shrink-0 overflow-hidden bg-sand sm:aspect-[4/3] sm:h-auto sm:w-full"><ImageWithFallback alt={`${recipe.image.alt}. Foto ilustrativa de una receta de muestra.`} className="object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transform-none" fill quality={75} sizes="(max-width: 639px) 115px, (max-width: 1023px) 46vw, 31vw" src={recipe.image.src}/></div>
      <div className="flex min-w-0 flex-1 flex-col justify-center p-2 pr-11 sm:block sm:p-4 sm:pr-5 lg:p-5">
        <p className="truncate text-xs font-semibold text-terracotta sm:text-sm">{recipe.category}<span className="ml-1 font-normal text-ink/55">· ejemplo</span></p>
        <h2 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-[1.1rem] text-ink group-hover:text-deep sm:mt-1.5 sm:text-lg sm:leading-snug lg:text-xl">{recipe.name}</h2>
        <p className="mt-0.5 line-clamp-2 text-xs leading-[0.85rem] text-ink/65 sm:mt-2 sm:text-sm sm:leading-relaxed">{recipe.description}</p>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs font-semibold text-ink/65 sm:mt-2 sm:text-sm"><span>{recipe.prepTime} prep.</span>{recipe.cookTime && <span className="hidden sm:inline">· {recipe.cookTime} cocción</span>}{recipe.difficulty && <span className="hidden rounded-lg bg-sand px-2 py-0.5 sm:inline">{recipe.difficulty}</span>}</div>
        <ul aria-label={`Ingredientes de muestra de ${recipe.name}`} className="mt-2 hidden flex-wrap gap-1.5 sm:flex">{recipe.ingredients.slice(0, 2).map((ingredient) => <li className="rounded-lg bg-sand px-2 py-1 text-xs font-medium text-ink/75" key={ingredient}>{ingredient}</li>)}</ul>
      </div>
    </Link>
    <div className="absolute right-0.5 top-0.5 z-10 sm:right-2 sm:top-2"><FavoriteButton compact kind="recipe" name={recipe.name} slug={recipe.slug}/></div>
  </article>;
}
