"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocalActivity } from "@/components/features/activity/LocalActivityProvider";

type AccountDemoFormProps = { mode: "login" | "register" };
type FormErrors = Partial<Record<"firstName" | "lastName" | "email" | "password", string>>;
const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function AccountDemoForm({ mode }: AccountDemoFormProps) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { startDemoSession } = useLocalActivity();
  const isRegister = mode === "register";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get("firstName") ?? "").trim();
    const lastName = String(data.get("lastName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const nextErrors: FormErrors = {};

    if (isRegister && !firstName) nextErrors.firstName = "Ingresá tu nombre.";
    if (isRegister && !lastName) nextErrors.lastName = "Ingresá tu apellido.";
    if (!email) nextErrors.email = "Ingresá tu correo electrónico.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Revisá el formato del correo electrónico.";
    if (!password) nextErrors.password = "Ingresá tu contraseña.";
    else if (isRegister && !passwordPattern.test(password)) nextErrors.password = "Usá al menos 8 caracteres, con una letra y un número.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    startDemoSession({ email, ...(isRegister ? { name: `${firstName} ${lastName}` } : {}) });
    event.currentTarget.reset();
    router.push("/cuenta?seccion=perfil");
  }

  return (
    <form className="mt-5 space-y-4" noValidate onSubmit={handleSubmit}>
      {isRegister && <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold text-ink">Nombre<input autoComplete="given-name" aria-describedby={errors.firstName ? "first-name-error" : undefined} aria-invalid={Boolean(errors.firstName)} className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta" name="firstName" required />{errors.firstName && <span className="mt-1 block text-xs font-semibold text-terracotta" id="first-name-error">{errors.firstName}</span>}</label>
        <label className="block text-sm font-bold text-ink">Apellido<input autoComplete="family-name" aria-describedby={errors.lastName ? "last-name-error" : undefined} aria-invalid={Boolean(errors.lastName)} className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta" name="lastName" required />{errors.lastName && <span className="mt-1 block text-xs font-semibold text-terracotta" id="last-name-error">{errors.lastName}</span>}</label>
      </div>}
      <label className="block text-sm font-bold text-ink">Correo electrónico<input autoComplete="email" aria-describedby={errors.email ? "email-error" : undefined} aria-invalid={Boolean(errors.email)} className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta" name="email" required type="email" />{errors.email && <span className="mt-1 block text-xs font-semibold text-terracotta" id="email-error">{errors.email}</span>}</label>
      <label className="block text-sm font-bold text-ink">Contraseña<span className="relative mt-1.5 block"><input autoComplete={isRegister ? "new-password" : "current-password"} aria-describedby={errors.password ? "password-error" : isRegister ? "password-hint" : undefined} aria-invalid={Boolean(errors.password)} className="min-h-12 w-full rounded-xl border border-border bg-cream px-4 pr-20 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta" minLength={isRegister ? 8 : undefined} name="password" required type={showPassword ? "text" : "password"} /><button aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} className="absolute inset-y-1 right-1 min-w-16 rounded-lg px-2 text-xs font-bold text-olive hover:bg-muted focus-visible:outline-offset-[-2px]" onClick={() => setShowPassword((visible) => !visible)} type="button">{showPassword ? "Ocultar" : "Mostrar"}</button></span>{isRegister && !errors.password && <span className="mt-1 block text-xs font-normal text-ink/60" id="password-hint">Mínimo 8 caracteres, con una letra y un número.</span>}{errors.password && <span className="mt-1 block text-xs font-semibold text-terracotta" id="password-error">{errors.password}</span>}</label>
      <button className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-olive px-5 font-bold text-on-brand transition-colors hover:bg-sage focus-visible:outline-offset-2 motion-reduce:transition-none" type="submit">{isRegister ? "Crear cuenta de demostración" : "Ingresar en modo demostración"}</button>
      <p className="text-xs leading-relaxed text-ink/60">No se verifica identidad y la contraseña no se conserva. Esta sesión solo permite revisar la interfaz.</p>
    </form>
  );
}
