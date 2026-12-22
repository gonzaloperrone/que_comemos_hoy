import Link from "next/link";
import { BrandWordmark } from "./BrandWordmark";
import { ThemeSelector } from "./ThemeSelector";
import { HeaderAccountLink } from "./HeaderAccountLink";
import { primaryNavigationItems } from "./navigation";

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-border bg-cream">
      <div className="mx-auto flex min-h-[4.5rem] max-w-6xl items-center justify-between gap-2 px-5 sm:gap-4 sm:px-8 md:min-h-20 lg:px-10">
        <BrandWordmark />

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {primaryNavigationItems.map((item) => (
            <Link
              className="rounded-xl px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface hover:text-olive"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
          <HeaderAccountLink />
        </nav>

        <div className="hidden lg:block">
          <ThemeSelector />
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <ThemeSelector />
          <HeaderAccountLink />
        </div>
      </div>
    </header>
  );
}
