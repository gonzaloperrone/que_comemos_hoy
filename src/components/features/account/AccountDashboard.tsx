"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FavoriteCollection } from "@/components/features/activity/FavoriteCollection";
import { useLocalActivity } from "@/components/features/activity/LocalActivityProvider";
import { AccountAvatar } from "@/components/features/account/AccountAvatar";
import { useToast } from "@/components/ui/ToastProvider";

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
  const busyRef = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const { endDemoSession } = useLocalActivity();
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) { dialog.showModal(); cancelRef.current?.focus(); }
    else if (!open && dialog.open) dialog.close();
  }, [open]);
  function confirm() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    endDemoSession();
    setOpen(false);
    router.push("/");
  }
  return <>
    <button className="shrink-0 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-terracotta transition-colors hover:bg-surface/70 focus-visible:outline-offset-[-2px] lg:mt-2 lg:border-t lg:border-border lg:pt-3" onClick={() => { busyRef.current = false; setBusy(false); setOpen(true); }} type="button">Cerrar sesión</button>
    <dialog aria-labelledby="signout-title" aria-describedby="signout-description" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]" onCancel={(event) => { event.preventDefault(); setOpen(false); }} onClick={(event) => { if (event.target === dialogRef.current) setOpen(false); }} onClose={() => setOpen(false)} ref={dialogRef}>
      <div className="p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Tu cuenta</p><h2 className="mt-1 text-xl font-extrabold text-olive" id="signout-title">¿Querés cerrar sesión?</h2><p className="mt-2 text-sm leading-relaxed text-ink/70" id="signout-description">Vas a salir de tu cuenta. Tus favoritos guardados permanecerán asociados a tu cuenta.</p><div className="mt-5 flex flex-col-reverse justify-end gap-2 sm:flex-row"><button className="min-h-11 rounded-xl border border-border bg-muted px-4 text-sm font-bold text-olive transition-colors hover:bg-cream" onClick={() => setOpen(false)} ref={cancelRef} type="button">Cancelar</button><button className="min-h-11 rounded-xl bg-terracotta px-4 text-sm font-bold text-on-brand transition-colors hover:bg-olive disabled:opacity-60" disabled={busy} onClick={confirm} type="button">{busy ? "Cerrando…" : "Cerrar sesión"}</button></div></div>
    </dialog>
  </>;
}

export function AccountDashboard() {
  const params = useSearchParams();
  const { session, updateDemoName } = useLocalActivity();
  const { showToast } = useToast();
  const requested = params.get("seccion");
  const active: SectionId = sections.some((section) => section.id === requested) ? requested as SectionId : "perfil";
  const selected = sections.find((section) => section.id === active) ?? sections[0];

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) { showToast("Revisá el nombre ingresado", "error"); return; }
    updateDemoName(name);
    showToast("Cambios guardados", "success");
  }

  if (!session) return <section className="mx-auto mt-5 max-w-6xl px-5 sm:px-8 lg:px-10"><div className="rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70"><h2 className="font-extrabold text-olive">Visitante</h2><p className="mt-1">Iniciá sesión o registrate para abrir las opciones personales.</p><div className="mt-3 flex flex-wrap gap-2"><Link className="inline-flex min-h-10 items-center rounded-lg bg-olive px-3 font-bold text-on-brand" href="/login">Iniciar sesión</Link><Link className="inline-flex min-h-10 items-center rounded-lg border border-border bg-surface px-3 font-bold text-olive" href="/registro">Registrarme</Link></div></div></section>;

  return <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 lg:hidden"><AccountAvatar active imageUrl={session.avatarUrl} name={session.name} size="md" /><span className="min-w-0"><span className="block truncate font-extrabold text-olive">{session.name}</span><span className="block text-xs text-ink/60">Cuenta de demostración</span></span></div>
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
        <header className="border-b border-border pb-4"><p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Cuenta · demostración</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-olive sm:text-3xl">{selected.label}</h1></header>
        {active === "perfil" && <section className="mt-5"><div className="flex items-center gap-3"><AccountAvatar imageUrl={session.avatarUrl} name={session.name} size="lg" /><div><h2 className="font-extrabold text-ink">{session.name}</h2><p className="text-sm text-ink/65">{session.email}</p></div></div><dl className="mt-5 divide-y divide-border border-y border-border text-sm"><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Nombre y apellido</dt><dd className="font-semibold text-ink">{session.name}</dd></div><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Correo electrónico</dt><dd className="font-semibold text-ink">{session.email}</dd></div><div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="font-semibold text-ink/60">Registro de muestra</dt><dd className="font-semibold text-ink">{session.createdAt ? new Date(session.createdAt).toLocaleDateString("es-UY") : "Sin fecha disponible"}</dd></div></dl></section>}
        {active === "favoritos" && <div className="mt-1"><FavoriteCollection basePath="/cuenta" /></div>}
        {active === "resenas" && <section className="mt-5"><h2 className="font-extrabold text-olive">Reseñas de esta cuenta</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">No hay reseñas de demostración asociadas a esta cuenta. Las reseñas que aparecen en las fichas pertenecen a autores ficticios del catálogo y no se atribuyen a tu perfil.</p></section>}
        {active === "opciones" && <section className="mt-5"><p className="mb-4 text-sm text-ink/65">Estos datos solo se modifican en la sesión visual de este navegador. No hay cambios de contraseña ni servicios conectados.</p><form className="max-w-xl space-y-4" key={session.name} onSubmit={saveName}><label className="block text-sm font-bold text-ink">Nombre y apellido<input autoComplete="name" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" defaultValue={session.name} name="name" required /></label><label className="block text-sm font-bold text-ink">Correo electrónico<input className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink/65" readOnly value={session.email} /></label><button className="min-h-11 rounded-xl bg-olive px-4 text-sm font-bold text-on-brand transition-colors hover:bg-sage" type="submit">Actualizar nombre</button></form><p className="mt-6 border-t border-border pt-4 text-sm text-ink/65">El tema visual se cambia desde el icono del header.</p></section>}
      </section>
    </div>
  </div>;
}
