"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FavoriteCollection } from "@/components/features/activity/FavoriteCollection";
import { useActivity } from "@/components/features/activity/ActivityProvider";
import { AccountAvatar } from "@/components/features/account/AccountAvatar";
import { useToast } from "@/components/ui/ToastProvider";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { DeleteAccountSection } from "@/components/features/account/DeleteAccountSection";

const sections = [
  { id: "perfil", label: "Mi perfil" },
  { id: "favoritos", label: "Favoritos" },
  { id: "resenas", label: "Mis reseñas" },
  { id: "opciones", label: "Opciones de cuenta" },
] as const;
type SectionId = (typeof sections)[number]["id"];

function ConfirmSignOut() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const { signOut } = useActivity();
  const { showToast } = useToast();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) { dialog.showModal(); cancelRef.current?.focus(); }
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    const success = await signOut();
    if (!success) {
      setBusy(false);
      showToast("No pudimos cerrar la sesión. Intentá nuevamente.", "error");
      return;
    }
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return <>
    <button className="shrink-0 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-terracotta transition-colors hover:bg-surface/70 focus-visible:outline-offset-[-2px] lg:mt-2 lg:border-t lg:border-border lg:pt-3" onClick={() => setOpen(true)} type="button">Cerrar sesión</button>
    <dialog aria-labelledby="signout-title" aria-describedby="signout-description" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]" onCancel={(event) => { event.preventDefault(); setOpen(false); }} onClick={(event) => { if (event.target === dialogRef.current) setOpen(false); }} onClose={() => setOpen(false)} ref={dialogRef}>
      <div className="p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Tu cuenta</p><h2 className="mt-1 text-xl font-extrabold text-olive" id="signout-title">¿Querés cerrar sesión?</h2><p className="mt-2 text-sm leading-relaxed text-ink/70" id="signout-description">Vas a salir de tu cuenta. Tus favoritos permanecerán asociados a ella.</p><div className="mt-5 flex flex-col-reverse justify-end gap-2 sm:flex-row"><button className="min-h-11 rounded-xl border border-border bg-muted px-4 text-sm font-bold text-olive transition-colors hover:bg-cream" onClick={() => setOpen(false)} ref={cancelRef} type="button">Cancelar</button><button className="min-h-11 rounded-xl bg-terracotta px-4 text-sm font-bold text-on-terracotta transition-colors hover:bg-olive disabled:opacity-60" disabled={busy} onClick={confirm} type="button">{busy ? "Cerrando…" : "Cerrar sesión"}</button></div></div>
    </dialog>
  </>;
}

export function AccountDashboard() {
  const params = useSearchParams();
  const { session, loading, accountErrors, retryingIssue, updateProfile, refresh, retryAccountIssue } = useActivity();
  const { showToast } = useToast();
  const [profileSaving, setProfileSaving] = useState(false);
  const requested = params.get("seccion");
  const active: SectionId = sections.some((section) => section.id === requested) ? requested as SectionId : "perfil";
  const selected = sections.find((section) => section.id === active) ?? sections[0];

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get("firstName") ?? "").trim();
    const lastName = String(data.get("lastName") ?? "").trim();
    if (!firstName || !lastName) { showToast("Ingresá tu nombre y apellido.", "error"); return; }
    if (profileSaving) return;
    setProfileSaving(true);
    try {
      if (await updateProfile(firstName, lastName)) showToast("Perfil actualizado.", "success");
      else showToast("No pudimos actualizar el perfil. Revisá tu conexión e intentá nuevamente.", "error");
    } catch {
      showToast("No pudimos actualizar el perfil. Intentá nuevamente.", "error");
    } finally {
      setProfileSaving(false);
    }
  }

  if (loading) return <div aria-label="Cargando tu cuenta" aria-live="polite" className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-10" role="status"><div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]"><div className="h-20 animate-pulse rounded-xl bg-muted motion-reduce:animate-none lg:h-72" /><div className="space-y-4 rounded-xl border border-border/70 bg-surface p-5"><div className="h-5 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" /><div className="h-9 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" /><div className="h-24 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" /></div></div></div>;

  if (accountErrors.includes("expired") || (!session && accountErrors.includes("connection"))) return <section className="mx-auto mt-5 max-w-6xl px-5 sm:px-8 lg:px-10"><div className="rounded-2xl border border-terracotta/25 bg-surface p-5"><p className="text-xs font-bold uppercase tracking-wide text-terracotta">{accountErrors.includes("expired") ? "Sesión vencida" : "No pudimos cargar la cuenta"}</p><h2 className="mt-2 text-xl font-extrabold text-olive">{accountErrors.includes("expired") ? "Volvé a ingresar para continuar" : "Hay un problema de conexión"}</h2><p className="mt-2 text-sm leading-relaxed text-ink/70">{accountErrors.includes("expired") ? "Tu sesión ya no está activa. Iniciá sesión nuevamente para acceder a tus opciones personales." : "La consulta de sesión tardó demasiado o no se pudo completar. Tus datos no se modificaron."}</p><div className="mt-4 flex flex-wrap gap-2"><button className="inline-flex min-h-11 items-center rounded-xl border border-border bg-muted px-4 text-sm font-bold text-olive hover:bg-cream" onClick={() => void refresh()} type="button">Intentar de nuevo</button><Link className="inline-flex min-h-11 items-center rounded-xl bg-olive px-4 text-sm font-bold text-on-brand" href="/login">Iniciar sesión</Link></div></div></section>;

  if (!session) return <section className="mx-auto mt-5 max-w-6xl px-5 sm:px-8 lg:px-10"><div className="rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70"><h2 className="font-extrabold text-olive">Visitante</h2><p className="mt-1">Iniciá sesión o registrate para acceder a tus opciones personales.</p><div className="mt-3 flex flex-wrap gap-2"><Link className="inline-flex min-h-10 items-center rounded-lg bg-olive px-3 font-bold text-on-brand" href="/login">Iniciar sesión</Link><Link className="inline-flex min-h-10 items-center rounded-lg border border-border bg-surface px-3 font-bold text-olive" href="/registro">Registrarme</Link></div></div></section>;

  return <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 lg:hidden"><AccountAvatar active imageUrl={session.avatarUrl} name={session.name} size="md" /><span className="min-w-0"><span className="block truncate font-extrabold text-olive">{session.name}</span><span className="block text-xs text-ink/60">Cuenta personal</span></span></div>
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
      <aside aria-label="Navegación de cuenta" className="rounded-2xl border border-border bg-muted p-3 lg:sticky lg:top-5 lg:p-4">
        <div className="hidden items-center gap-3 border-b border-border px-2 pb-4 lg:flex"><AccountAvatar imageUrl={session.avatarUrl} name={session.name} size="md" /><span className="min-w-0"><span className="block truncate font-extrabold text-olive">{session.name}</span><span className="block text-xs text-ink/60">{session.role === "admin" ? "Administración" : "Mi cuenta"}</span></span></div>
        <nav aria-label="Secciones personales" className="flex gap-1 overflow-x-auto lg:mt-3 lg:flex-col lg:overflow-visible">
          {sections.map((section) => <Link aria-current={active === section.id ? "page" : undefined} className={`shrink-0 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-offset-[-2px] ${active === section.id ? "bg-surface text-olive shadow-sm" : "text-ink/70 hover:bg-surface/70 hover:text-olive"}`} href={`/cuenta?seccion=${section.id}`} key={section.id}>{section.label}</Link>)}
          {session.role === "admin" && <Link className="shrink-0 rounded-xl px-3 py-2.5 text-sm font-semibold text-olive transition-colors hover:bg-surface/70" href="/admin">Panel de administración</Link>}
          <ConfirmSignOut />
        </nav>
      </aside>
      <section aria-label="Contenido de cuenta" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-6 lg:p-7">
        {accountErrors.length > 0 && session && <div aria-label="Problemas de sincronización" className="mb-4 space-y-2" role="status">{accountErrors.map((issue) => {
          const messages: Record<typeof issue, string> = {
            profile: "No pudimos sincronizar tu nombre y apellido del perfil.",
            role: "No pudimos verificar tu tipo de cuenta. El acceso administrativo se comprobará nuevamente en el servidor.",
            favorites: "No pudimos cargar tus favoritos.",
            connection: "La conexión tardó demasiado; los datos disponibles se mantienen en pantalla.",
            expired: "Tu sesión venció.",
          };
          return <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-terracotta/25 bg-muted px-3 py-3 text-sm text-ink/75" key={issue}><span>{messages[issue]}</span><button className="inline-flex min-h-10 items-center rounded-lg px-3 font-bold text-terracotta hover:bg-surface disabled:cursor-wait disabled:opacity-60" disabled={retryingIssue === issue} onClick={() => void retryAccountIssue(issue)} type="button">{retryingIssue === issue ? <LoadingSpinner label="Reintentando…" /> : "Reintentar"}</button></div>;
        })}</div>}
        <header className="border-b border-border pb-4"><p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Cuenta personal</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-olive sm:text-3xl">{selected.label}</h1></header>
        {active === "perfil" && <section className="mt-5"><div className="flex items-center gap-3"><AccountAvatar imageUrl={session.avatarUrl} name={session.name} size="lg" /><div><h2 className="font-extrabold text-ink">{session.name}</h2><p className="text-sm text-ink/65">{session.email}</p></div></div><dl className="mt-5 divide-y divide-border border-y border-border text-sm"><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Nombre y apellido</dt><dd className="font-semibold text-ink">{session.name}</dd></div><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Correo electrónico</dt><dd className="font-semibold text-ink">{session.email}</dd></div><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Fecha de registro</dt><dd className="font-semibold text-ink">{session.createdAt ? new Date(session.createdAt).toLocaleDateString("es-UY") : "Sin fecha disponible"}</dd></div></dl></section>}
        {active === "favoritos" && <div className="mt-1"><FavoriteCollection basePath="/cuenta" /></div>}
        {active === "resenas" && <section className="mt-5"><h2 className="font-extrabold text-olive">Reseñas de esta cuenta</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">La gestión de reseñas todavía no está conectada. No se muestran aquí reseñas de demostración como si fueran tuyas.</p></section>}
        {active === "opciones" && <section className="mt-5"><p className="mb-4 text-sm text-ink/65">Los cambios se guardan en tu perfil de Qué comemos hoy.</p><form className="max-w-xl space-y-4" key={`${session.firstName}-${session.lastName}`} onSubmit={saveProfile}><label className="block text-sm font-bold text-ink">Nombre<input autoComplete="given-name" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" defaultValue={session.firstName} name="firstName" required /></label><label className="block text-sm font-bold text-ink">Apellido<input autoComplete="family-name" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" defaultValue={session.lastName} name="lastName" required /></label><label className="block text-sm font-bold text-ink">Correo electrónico<input className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink/65" readOnly value={session.email} /></label><button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-olive px-4 text-sm font-bold text-on-brand transition-colors hover:bg-sage disabled:cursor-wait disabled:opacity-70" disabled={profileSaving} type="submit">{profileSaving && <LoadingSpinner />} {profileSaving ? "Guardando…" : "Guardar cambios"}</button></form><p className="mt-6 border-t border-border pt-4 text-sm text-ink/65">El tema visual se cambia desde el icono del header.</p><DeleteAccountSection /></section>}
      </section>
    </div>
  </div>;
}
