import Link from "next/link";
import { PasswordUpdateForm } from "@/components/features/account/PasswordUpdateForm";

export default function UpdatePasswordPage() {
  return <div className="mx-auto max-w-xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12"><Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-bold text-olive hover:bg-surface" href="/login">← Ingresar</Link><section className="mt-4 rounded-3xl border border-terracotta/20 bg-surface p-5 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">Tu cuenta</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-olive">Elegí una nueva contraseña</h1><p className="mt-2 text-sm leading-relaxed text-ink/70">Abriste el enlace de recuperación. La sesión temporal se mantiene en una cookie protegida.</p><PasswordUpdateForm /></section></div>;
}
