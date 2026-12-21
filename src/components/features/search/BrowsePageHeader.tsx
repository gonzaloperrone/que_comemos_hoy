import { SearchBar } from "./SearchBar";

type BrowsePageHeaderProps = {
  area: string;
  title: string;
  description: string;
  tone: "olive" | "terracotta" | "sage";
};

export function BrowsePageHeader({ area, title, description, tone }: BrowsePageHeaderProps) {
  const toneClass = { olive: "text-olive", terracotta: "text-terracotta", sage: "text-sage" }[tone];
  return (
    <header className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
      <p className={`text-xs font-bold uppercase tracking-[0.14em] ${toneClass}`}>{area} · guía de muestra</p>
      <h1 className={`mt-2 text-3xl font-extrabold tracking-tight ${toneClass} sm:text-4xl`}>{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70 sm:text-base">{description}</p>
      <div className="mt-5 max-w-3xl">
        <SearchBar />
      </div>
    </header>
  );
}
