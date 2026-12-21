"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocalActivity } from "@/components/features/activity/LocalActivityProvider";
import { ThemeSelector } from "@/components/layout/ThemeSelector";

const links = [
  { href: "/admin", label: "Resumen", icon: "⌂" },
  { href: "/admin/restaurantes", label: "Restaurantes", icon: "◉" },
  { href: "/admin/recetas", label: "Recetas", icon: "▤" },
  { href: "/admin/mercados", label: "Mercados", icon: "⌑" },
  { href: "/admin/resenas", label: "Reseñas", icon: "☆" },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, endDemoSession } = useLocalActivity();

  function leavePanel() {
    if (session) endDemoSession();
    router.push("/");
  }

  return (
    <div className="min-h-[100svh] bg-cream text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link aria-label="Panel administrativo, ir al resumen" className="flex min-h-11 items-center gap-3 rounded-xl px-2 font-extrabold text-olive focus-visible:outline-offset-2" href="/admin">
            <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-xl bg-olive text-sm text-on-brand">Q</span>
            <span className="leading-tight">Qué comemos hoy<span className="block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-terracotta">Panel de gestión · demo</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-ink/65 sm:inline">{session ? `Sesión de muestra · ${session.name}` : "Acceso de demostración"}</span>
            <ThemeSelector />
            <button className="min-h-11 rounded-xl border border-border px-3 text-sm font-bold text-olive transition-colors hover:bg-muted" onClick={leavePanel} type="button">Cerrar sesión</button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-4 sm:px-6 lg:flex-row lg:gap-8 lg:px-8 lg:py-7">
        <aside aria-label="Menú del panel" className="shrink-0 lg:w-60">
          <nav className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-5 lg:flex-col lg:overflow-visible lg:rounded-3xl lg:border lg:border-border lg:bg-surface lg:p-3 lg:shadow-sm">
            {links.map((link) => {
              const active = link.href === "/admin" ? pathname === link.href : pathname.startsWith(link.href);
              return <Link aria-current={active ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors focus-visible:outline-offset-2 ${active ? "bg-olive text-on-brand" : "text-ink/75 hover:bg-muted hover:text-olive"}`} href={link.href} key={link.href}><span aria-hidden="true" className="grid h-6 w-6 place-items-center text-base">{link.icon}</span>{link.label}</Link>;
            })}
            <Link className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-bold text-terracotta transition-colors hover:bg-muted lg:mt-2 lg:border-t lg:border-border lg:pt-2" href="/"><span aria-hidden="true" className="grid h-6 w-6 place-items-center">↗</span>Volver a la web</Link>
          </nav>
        </aside>
        <div className="admin-route-content route-enter min-w-0 flex-1" key={pathname}>{children}</div>
      </div>
    </div>
  );
}
