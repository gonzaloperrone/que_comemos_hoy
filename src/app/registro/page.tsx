import Link from "next/link";
import { AccountAuthForm } from "@/components/features/account/AccountAuthForm";

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12">
      <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-terracotta hover:bg-surface focus-visible:outline-offset-2" href="/cuenta">← Volver a cuenta</Link>
      <section className="mt-4 rounded-3xl border border-terracotta/20 bg-surface p-5 shadow-sm shadow-ink/5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">Tu cuenta</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-terracotta">Crear cuenta</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">Creá tu cuenta para guardar tus favoritos. Te enviaremos un correo para confirmar el registro.</p>
        <AccountAuthForm mode="register" />
        <p className="mt-2 text-sm text-ink/70">¿Ya tenés cuenta? <Link className="font-bold text-terracotta underline decoration-terracotta/40 underline-offset-4 hover:decoration-terracotta" href="/login">Ingresar</Link></p>
      </section>
    </div>
  );
}
