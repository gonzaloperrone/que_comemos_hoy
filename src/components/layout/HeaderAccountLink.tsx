"use client";

import Link from "next/link";
import { useActivity } from "@/components/features/activity/ActivityProvider";
import { AccountAvatar } from "@/components/features/account/AccountAvatar";

function PersonIcon() {
  return <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.3" stroke="currentColor" strokeWidth="1.7"/><path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7"/></svg>;
}

export function HeaderAccountLink() {
  const { session, loading } = useActivity();
  if (loading) return <span aria-label="Cargando cuenta" className="ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-olive" role="status"><PersonIcon /></span>;
  if (!session) return <Link aria-label="Ingresar o crear una cuenta" className="ml-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-bold text-olive transition-colors hover:border-olive/40 hover:bg-muted focus-visible:outline-offset-2 lg:ml-2 lg:min-w-0 lg:border-0 lg:bg-olive lg:px-5 lg:text-on-brand lg:hover:bg-sage" href="/login"><PersonIcon/><span className="hidden lg:inline">Ingresar</span></Link>;

  const firstName = session.name.trim().split(/\s+/)[0] || "Cuenta";
  return <Link aria-label={`Abrir cuenta de ${session.name}`} className="ml-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-2 transition-colors hover:border-olive/35 hover:bg-muted focus-visible:outline-offset-2 lg:ml-2 lg:px-3" href="/cuenta"><AccountAvatar active imageUrl={session.avatarUrl} name={session.name} size="sm"/><span className="hidden max-w-24 truncate text-sm font-semibold text-olive lg:inline">{firstName}</span></Link>;
}
