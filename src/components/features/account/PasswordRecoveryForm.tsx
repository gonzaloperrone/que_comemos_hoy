"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export function PasswordRecoveryForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    if (!email) { setMessage("Ingresá el correo asociado a tu cuenta."); return; }
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/restablecer-contrasena")}`,
    });
    setMessage(error ? "No pudimos enviar el enlace. Revisá el correo e intentá nuevamente." : "Si existe una cuenta con ese correo, vas a recibir un enlace para cambiar la contraseña.");
    setBusy(false);
  }
  return <form className="mt-5 space-y-4" onSubmit={submit}>
    <label className="block text-sm font-bold text-ink">Correo electrónico<input autoComplete="email" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal outline-none focus-visible:outline-2 focus-visible:outline-terracotta" name="email" required type="email" /></label>
    {message && <p aria-live="polite" className="rounded-xl bg-muted p-3 text-sm text-ink">{message}</p>}
    <button className="min-h-12 w-full rounded-xl bg-olive px-5 font-bold text-on-brand transition-colors hover:bg-sage disabled:opacity-60" disabled={busy} type="submit">{busy ? "Enviando…" : "Enviar enlace"}</button>
    <Link className="inline-flex min-h-10 items-center text-sm font-bold text-terracotta" href="/login">Volver a ingresar</Link>
  </form>;
}
