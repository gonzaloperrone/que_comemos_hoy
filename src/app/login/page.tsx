import Link from "next/link";
import { AccountAuthForm } from "@/components/features/account/AccountAuthForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-xl px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12">
      <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-olive hover:bg-surface focus-visible:outline-offset-2" href="/cuenta">← Volver a cuenta</Link>
      <section className="mt-4 rounded-3xl border border-olive/20 bg-surface p-5 shadow-sm shadow-ink/5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-olive">Tu cuenta</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-olive">Ingresar</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">Ingresá para acceder a tus favoritos y opciones personales.</p>
        {params.error === "confirmation" && <p className="mt-3 rounded-xl border border-terracotta/25 bg-muted p-3 text-sm text-ink" role="status">El enlace de confirmación no pudo validarse o ya venció. Ingresá con tus datos o solicitá un nuevo enlace.</p>}
        <AccountAuthForm mode="login" />
        <Link className="mt-3 inline-flex min-h-10 items-center text-sm font-bold text-terracotta hover:underline" href="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
        <p className="mt-2 text-sm text-ink/70">¿Todavía no tenés cuenta? <Link className="font-bold text-terracotta underline decoration-terracotta/40 underline-offset-4 hover:decoration-terracotta" href="/registro">Crear cuenta</Link></p>
      </section>
    </div>
  );
}
