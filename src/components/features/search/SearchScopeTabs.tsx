import Link from "next/link";
import type { SearchScope } from "@/lib/search";

const tabs: { id: SearchScope; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "restaurantes", label: "Restaurantes" },
  { id: "recetas", label: "Recetas" },
  { id: "mercados", label: "Mercados" },
];

type SearchScopeTabsProps = {
  query: string;
  activeScope: SearchScope;
};

export function SearchScopeTabs({ query, activeScope }: SearchScopeTabsProps) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);

  return (
    <nav aria-label="Filtrar resultados por área" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-2 border-b border-border">
        {tabs.map((tab) => {
          const tabParams = new URLSearchParams(params);
          if (tab.id !== "todos") tabParams.set("tipo", tab.id);

          return (
            <li key={tab.id}>
              <Link
                aria-current={activeScope === tab.id ? "page" : undefined}
                className={`inline-flex min-h-12 items-center rounded-t-xl border-b-2 px-4 text-sm font-bold transition-colors ${
                  activeScope === tab.id
                    ? "border-terracotta bg-surface text-olive shadow-sm shadow-ink/5"
                    : "border-transparent text-ink/65 transition-colors hover:border-border hover:text-olive"
                }`}
                href={`/buscar${tabParams.size > 0 ? `?${tabParams.toString()}` : ""}`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
