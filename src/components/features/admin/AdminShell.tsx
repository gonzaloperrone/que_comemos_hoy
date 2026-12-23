"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useActivity } from "@/components/features/activity/ActivityProvider";
import { ThemeSelector } from "@/components/layout/ThemeSelector";
import { useToast } from "@/components/ui/ToastProvider";

const links = [
  { href: "/admin", label: "Resumen", icon: "▦" },
  { href: "/admin/restaurantes", label: "Restaurantes", icon: "▣" },
  { href: "/admin/recetas", label: "Recetas", icon: "▤" },
  { href: "/admin/mercados", label: "Mercados", icon: "⌂" },
  { href: "/admin/recomendaciones", label: "Recomendaciones", icon: "☆" },
  { href: "/admin/biblioteca", label: "Biblioteca multimedia", icon: "▧" },
  { href: "/admin/resenas", label: "Reseñas", icon: "☆" },
  { href: "/admin/categorias", label: "Categorías y catálogos", icon: "☷" },
  { href: "/admin/historial", label: "Historial", icon: "◷" },
] as const;

function Navigation({ onNavigate, pathname }: { onNavigate?: () => void; pathname: string }) {
  return <nav aria-label="Navegación administrativa" className="space-y-1">
    {links.map((link) => {
      const active = link.href === "/admin" ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
      return <Link aria-current={active ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive ${active ? "bg-olive text-on-brand font-semibold" : "text-ink/75 hover:bg-muted hover:text-ink"}`} href={link.href} key={link.href} onClick={onNavigate}>
        <span aria-hidden="true" className="w-5 text-center text-base">{link.icon}</span><span>{link.label}</span>
      </Link>;
    })}
    <div className="my-3 border-t border-border" />
    <Link className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-terracotta hover:bg-muted" href="/" onClick={onNavigate}><span aria-hidden="true" className="w-5 text-center">↗</span>Volver a la web</Link>
  </nav>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, signOut } = useActivity();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setDrawerOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKeyDown); };
  }, [drawerOpen]);

  async function leavePanel() {
    const signedOut = await signOut();
    if (signedOut) { router.push("/"); router.refresh(); }
    else showToast("No pudimos cerrar la sesión. Intentá nuevamente.", "error");
  }

  return <div className="min-h-[100svh] bg-cream text-ink">
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex min-h-14 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button aria-label="Abrir menú administrativo" aria-expanded={drawerOpen} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-ink hover:bg-muted lg:hidden" onClick={() => setDrawerOpen(true)} type="button"><span aria-hidden="true" className="text-xl">☰</span></button>
          <Link aria-label="Panel administrativo, ir al resumen" className="flex min-h-10 min-w-0 items-center gap-2.5 font-semibold text-olive" href="/admin">
            <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-olive text-xs font-bold text-on-brand">Q</span>
            <span className="min-w-0 leading-tight"><span className="block truncate text-sm sm:text-base">Qué comemos hoy</span><span className="hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/55 sm:block">Administración</span></span>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-[220px] truncate text-xs text-ink/60 md:inline">{session ? `Administración · ${session.name}` : "Verificando sesión…"}</span>
          <ThemeSelector />
          <button className="min-h-10 rounded-md border border-border px-3 text-xs font-semibold text-ink hover:bg-muted sm:text-sm" onClick={leavePanel} type="button">Cerrar sesión</button>
        </div>
      </div>
    </header>

    <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-5 sm:px-6 lg:py-7">
      <aside aria-label="Menú del panel" className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-20 rounded-lg border border-border bg-surface p-2"><Navigation pathname={pathname}/></div>
      </aside>
      <main className="admin-route-content route-enter min-w-0 flex-1" key={pathname}>{children}</main>
    </div>

    {drawerOpen && <div className="fixed inset-0 z-[70] lg:hidden">
      <button aria-label="Cerrar menú" className="absolute inset-0 bg-black/45" onClick={() => setDrawerOpen(false)} type="button" />
      <aside aria-label="Menú administrativo" aria-modal="true" className="relative flex h-full w-[min(86vw,340px)] flex-col border-r border-border bg-surface p-4 shadow-xl" role="dialog">
        <div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><p className="text-sm font-semibold text-ink">Menú</p><p className="mt-0.5 text-xs text-ink/60">{session?.name ?? "Cuenta administradora"}</p></div><button aria-label="Cerrar menú" autoFocus className="h-10 w-10 rounded-md border border-border text-lg hover:bg-muted" onClick={() => setDrawerOpen(false)} type="button">×</button></div>
        <div className="flex-1 overflow-y-auto"><Navigation onNavigate={() => setDrawerOpen(false)} pathname={pathname}/></div>
        <div className="border-t border-border pt-3 text-xs text-ink/50">Qué comemos hoy · Administración</div>
      </aside>
    </div>}
  </div>;
}
