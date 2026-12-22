"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountAvatar } from "@/components/features/account/AccountAvatar";
import { useLocalActivity } from "@/components/features/activity/LocalActivityProvider";

const items = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/restaurantes", label: "Restaurantes", icon: "restaurant" },
  { href: "/recetas", label: "Recetas", icon: "recipe" },
  { href: "/mercados", label: "Mercados", icon: "market" },
  { href: "/cuenta", label: "Cuenta", icon: "account" },
] as const;

type NavigationIconName = (typeof items)[number]["icon"];

function NavigationIcon({ name }: { name: NavigationIconName }) {
  const common = { "aria-hidden": true as const, className: "h-full w-full", fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.7 };

  if (name === "home") {
    return <svg {...common} viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /></svg>;
  }
  if (name === "restaurant") {
    return <svg {...common} viewBox="0 0 24 24"><circle cx="15" cy="14" r="5.5" /><path d="M3.5 3v6.5M6 3v6.5M8.5 3v6.5M6 9.5V21M19.5 3v18M19.5 3c-2.5 2-3.5 4.5-3.5 7h3.5" /></svg>;
  }
  if (name === "recipe") {
    return <svg {...common} viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 1 4 16.5v-11Z" /><path d="M4 16.5A2.5 2.5 0 0 1 6.5 14H20M8 7h8M8 10h6" /></svg>;
  }
  if (name === "market") {
    return <svg {...common} viewBox="0 0 24 24"><path d="M4 9h16l-1.5 11h-13L4 9Z" /><path d="M8 9a4 4 0 0 1 8 0M8 12v1m4-1v1m4-1v1" /></svg>;
  }
  return <svg {...common} viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></svg>;
}

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/cuenta") return ["/cuenta", "/login", "/registro", "/mi-cuenta", "/favoritos"].some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNavigation() {
  const pathname = usePathname();
  const { session } = useLocalActivity();

  return (
    <nav aria-label="Navegación inferior" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-lg shadow-ink/10 backdrop-blur-md lg:hidden">
      <ul className="mx-auto grid min-h-16 max-w-xl grid-cols-5 items-stretch px-1">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <li className="min-w-0" key={item.href}>
              <Link
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[0.65rem] font-bold leading-tight transition-colors focus-visible:outline-offset-[-2px] motion-reduce:transition-none ${active ? "text-olive" : "text-ink/65 hover:text-olive"}`}
                href={item.href}
              >
                <span className={`flex h-8 w-10 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none ${active ? "bg-olive/10" : "bg-transparent"}`}>
                  {item.icon === "account" && session ? <AccountAvatar active={active} imageUrl={session.avatarUrl} name={session.name} size="sm" /> : <span className="h-5 w-5"><NavigationIcon name={item.icon} /></span>}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
