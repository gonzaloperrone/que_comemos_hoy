
import Link from "next/link";

type CategoryFiltersProps = {
  basePath: string;
  categories: readonly string[];
  selected?: string;
};

export function CategoryFilters({ basePath, categories, selected }: CategoryFiltersProps) {
  return (
    <nav aria-label="Filtrar por categoría" className="mt-4 min-w-0">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-ink/60">Categorías gastronómicas</p>
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain pb-2">
        <li>
          <Link
            aria-current={!selected ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
              !selected ? "border-olive bg-olive text-on-brand" : "border-border bg-surface text-olive hover:border-olive"
            }`}
            href={basePath}
          >
            Todas
          </Link>
        </li>
        {categories.map((category) => {
          const isSelected = selected === category;

          return (
            <li key={category}>
              <Link
                aria-current={isSelected ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
                  isSelected ? "border-olive bg-olive text-on-brand" : "border-border bg-surface text-olive hover:border-olive"
                }`}
                href={`${basePath}?categoria=${encodeURIComponent(category)}`}
              >
                {category}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
