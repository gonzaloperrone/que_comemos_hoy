"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function PasswordUpdateForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    if (password.length < 8) { setMessage("La contraseña debe tener al menos 8 caracteres."); return; }
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) { setMessage("El enlace venció o no es válido. Solicitá uno nuevo desde Ingresar."); return; }
    router.replace("/cuenta?seccion=opciones");
    router.refresh();
  }
  return <form className="mt-5 space-y-4" onSubmit={submit}>
    <label className="block text-sm font-bold text-ink">Nueva contraseña<input autoComplete="new-password" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" minLength={8} name="password" required type="password" /></label>
    {message && <p aria-live="polite" className="rounded-xl bg-muted p-3 text-sm text-ink">{message}</p>}
    <button className="min-h-12 w-full rounded-xl bg-olive px-5 font-bold text-on-brand transition-colors hover:bg-sage disabled:opacity-60" disabled={busy} type="submit">{busy ? "Guardando…" : "Actualizar contraseña"}</button>
  </form>;
}
