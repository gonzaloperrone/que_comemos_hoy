import { Button } from "@/components/ui/Button";

type SearchBarProps = {
  initialValue?: string;
  placeholder?: string;
  compact?: boolean;
};

export function SearchBar({
  initialValue = "",
  placeholder = "Restaurante, receta, mercado o ingrediente...",
  compact = false,
}: SearchBarProps) {
  return (
    <form action="/buscar" className={`flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm shadow-ink/5 sm:flex-row ${compact ? "" : "sm:gap-3"}`} role="search">
      <label className="sr-only" htmlFor="content-search">Buscar en restaurantes, recetas y mercados</label>
      <input
        className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-base text-ink outline-none placeholder:text-ink/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
        defaultValue={initialValue}
        id="content-search"
        name="q"
        placeholder={placeholder}
        type="search"
      />
      <Button className="min-h-12 px-5" type="submit" variant="primary">
        <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
        Buscar
      </Button>
    </form>
  );
}
