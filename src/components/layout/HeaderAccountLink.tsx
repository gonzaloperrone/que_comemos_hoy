"use client";

import Link from "next/link";
import { useLocalActivity } from "@/components/features/activity/LocalActivityProvider";
import { AccountAvatar } from "@/components/features/account/AccountAvatar";

export function HeaderAccountLink() {
  const { session } = useLocalActivity();
  if (!session) return <Link className="ml-2 rounded-xl bg-olive px-5 py-3 text-sm font-bold text-on-brand transition-colors hover:bg-sage" href="/login">Ingresar</Link>;

  const firstName = session.name.trim().split(/\s+/)[0] || "Cuenta";
  return <Link aria-label={`Abrir cuenta de ${session.name}`} className="ml-2 hidden min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-2.5 text-sm font-semibold text-olive transition-colors hover:border-olive/35 hover:bg-muted focus-visible:outline-offset-2 lg:inline-flex lg:min-w-0 lg:px-3" href="/cuenta"><AccountAvatar active imageUrl={session.avatarUrl} name={session.name} size="sm" /><span className="hidden max-w-24 truncate lg:inline">{firstName}</span></Link>;
}
