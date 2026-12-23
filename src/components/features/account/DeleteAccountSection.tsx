"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useActivity } from "@/components/features/activity/ActivityProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

const confirmationPhrase = "ELIMINAR MI CUENTA";

type DeleteResponse = { ok?: boolean; code?: string };

function deletionMessage(code: string | undefined) {
  if (code === "last_admin") return "No se puede eliminar esta cuenta porque es la última administradora activa. Primero debe haber otra cuenta administradora activa.";
  if (code === "reauth_required") return "La verificación de identidad venció. Volvé a confirmar tu contraseña e intentá de nuevo.";
  if (code === "unsupported_provider") return "Todavía no está disponible la verificación para este método de ingreso. No se eliminó la cuenta.";
  if (code === "not_authenticated") return "Tu sesión ya no está activa. Iniciá sesión nuevamente.";
  return "No pudimos eliminar la cuenta. No te mostraremos una confirmación hasta que el servidor termine la operación.";
}

export function DeleteAccountSection() {
  const { session, reauthenticate, clearAfterAccountDeletion } = useActivity();
  const { showToast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const phraseRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const supportsPasswordReauth = session?.authProvider === "email";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      (supportsPasswordReauth ? passwordRef : phraseRef).current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, supportsPasswordReauth]);

  function closeDialog() {
    if (busy) return;
    setOpen(false);
    setPhrase("");
    setPassword("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    if (phrase !== confirmationPhrase) {
      setError(`Escribí exactamente ${confirmationPhrase}.`);
      phraseRef.current?.focus();
      return;
    }
    if (!supportsPasswordReauth) {
      setError(deletionMessage("unsupported_provider"));
      return;
    }
    if (!password) {
      setError("Ingresá tu contraseña actual para verificar que sos vos.");
      passwordRef.current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    const passwordToVerify = password;
    setPassword("");
    try {
      if (!await reauthenticate(passwordToVerify)) {
        setError("No pudimos verificar la contraseña. Revisala e intentá nuevamente.");
        return;
      }

      const response = await fetch("/api/account/delete", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirmation: phrase }),
      });
      let result: DeleteResponse = {};
      try { result = await response.json() as DeleteResponse; } catch { /* Response has no parseable body. */ }
      if (!response.ok || result.ok !== true) {
        setError(deletionMessage(result.code));
        return;
      }

      await clearAfterAccountDeletion();
      setOpen(false);
      router.replace("/");
      router.refresh();
      showToast("Tu cuenta se eliminó y la sesión se cerró.", "success");
    } catch {
      setError("No pudimos completar la solicitud por un problema de conexión. Tu cuenta no se marcó como eliminada.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }

  return <section aria-labelledby="delete-account-heading" className="mt-8 border-t border-border pt-6">
    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-terracotta">Zona de peligro</p>
    <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h2 className="text-lg font-extrabold text-ink" id="delete-account-heading">Eliminar mi cuenta</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink/75">Podés eliminar tu cuenta de Qué comemos hoy. Esta acción es permanente y no podrás recuperar el acceso ni tus datos personales asociados.</p>
      </div>
      <button className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center rounded-xl border border-terracotta/50 px-4 text-sm font-bold text-terracotta transition-colors hover:bg-terracotta/10 focus-visible:outline-offset-2" onClick={() => setOpen(true)} type="button">Eliminar mi cuenta</button>
    </div>

    <dialog aria-describedby="delete-account-description" aria-labelledby="delete-account-title" className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/60" onCancel={(event) => { event.preventDefault(); closeDialog(); }} onClick={(event) => { if (event.target === dialogRef.current) closeDialog(); }} onClose={() => { if (!busy) setOpen(false); }} ref={dialogRef}>
      <form className="space-y-4 p-5 sm:p-6" onSubmit={submit}>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-terracotta">Zona de peligro</p>
          <h2 className="mt-1 text-xl font-extrabold text-olive" id="delete-account-title">¿Estás seguro de que querés eliminar tu cuenta?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75" id="delete-account-description">Esta acción es permanente. Se eliminarán tus datos privados del perfil, tu rol y tus favoritos. Tus reseñas se ocultarán y anonimizarán; sus fotografías se retirarán y se programará la limpieza de los archivos.</p>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">El contenido gastronómico del catálogo no se borra por eliminar una cuenta. Si eras la última administradora activa, el servidor bloqueará la operación.</p>
        </div>

        {supportsPasswordReauth ? <label className="block text-sm font-bold" htmlFor="delete-account-password">Contraseña actual<input autoComplete="current-password" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" id="delete-account-password" onChange={(event) => setPassword(event.target.value)} ref={passwordRef} type="password" value={password} /></label> : <p className="rounded-xl bg-muted p-3 text-sm text-ink/75">Esta cuenta usa otro método de ingreso. La eliminación queda bloqueada porque todavía no está configurada la reautenticación segura para ese proveedor.</p>}

        <label className="block text-sm font-bold" htmlFor="delete-account-confirmation">Para confirmar, escribí <span className="font-extrabold text-terracotta">{confirmationPhrase}</span><input autoComplete="off" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal uppercase outline-none focus-visible:outline-2 focus-visible:outline-terracotta" id="delete-account-confirmation" onChange={(event) => setPhrase(event.target.value)} ref={phraseRef} value={phrase} /></label>
        {error && <p className="rounded-xl border border-terracotta/30 bg-terracotta/10 p-3 text-sm font-semibold text-terracotta" role="alert">{error}</p>}

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
          <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-muted px-4 text-sm font-bold text-olive hover:bg-sage-surface disabled:opacity-60" disabled={busy} onClick={closeDialog} type="button">Cancelar</button>
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-terracotta px-4 text-sm font-bold text-on-terracotta hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || phrase !== confirmationPhrase || !password || !supportsPasswordReauth} type="submit">{busy && <LoadingSpinner />} {busy ? "Eliminando cuenta…" : "Confirmar eliminación"}</button>
        </div>
      </form>
    </dialog>
  </section>;
}
