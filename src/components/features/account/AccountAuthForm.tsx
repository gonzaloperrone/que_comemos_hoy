
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountAuthFormProps = { mode: "login" | "register" };
type FormErrors = Partial<
  Record<"firstName" | "lastName" | "email" | "password", string>
>;

const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function AccountAuthForm({ mode }: AccountAuthFormProps) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const firstName = String(data.get("firstName") ?? "").trim();
    const lastName = String(data.get("lastName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");

    const nextErrors: FormErrors = {};

    if (isRegister && !firstName) nextErrors.firstName = "Ingresá tu nombre.";
    if (isRegister && !lastName) nextErrors.lastName = "Ingresá tu apellido.";
    if (!email) nextErrors.email = "Ingresá tu correo electrónico.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Revisá el formato del correo electrónico.";
    }

    if (!password) nextErrors.password = "Ingresá tu contraseña.";
    else if (isRegister && !passwordPattern.test(password)) {
      nextErrors.password =
        "Usá al menos 8 caracteres, con una letra y un número.";
    }

    setErrors(nextErrors);
    setMessage("");

    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);

    try {
      const supabase = createClient();

      if (isRegister) {
        const { data: authData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/cuenta?seccion=perfil")}`,
            data: {
              first_name: firstName,
              last_name: lastName,
            },
          },
        });

        if (error) throw error;

        form.reset();

        if (authData.session) {
          router.push("/cuenta?seccion=perfil");
          router.refresh();
        } else {
          setMessage(
            "¡Tu registro fue recibido! Revisá tu correo electrónico para confirmar la cuenta antes de ingresar."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        form.reset();
        router.push("/cuenta?seccion=perfil");
        router.refresh();
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Ocurrió un error inesperado.";

      if (
        errorMessage.toLowerCase().includes("invalid login credentials")
      ) {
        setMessage("El correo o la contraseña son incorrectos.");
      } else if (
        errorMessage.toLowerCase().includes("user already registered")
      ) {
        setMessage("Ya existe una cuenta con ese correo electrónico.");
      } else {
        setMessage(
          "No pudimos completar la operación. Revisá los datos e intentá nuevamente."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-5 space-y-4" noValidate onSubmit={handleSubmit}>
      {isRegister && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold text-ink">
            Nombre
            <input
              autoComplete="given-name"
              aria-invalid={Boolean(errors.firstName)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta"
              name="firstName"
              required
            />
            {errors.firstName && (
              <span className="mt-1 block text-xs font-semibold text-terracotta">
                {errors.firstName}
              </span>
            )}
          </label>

          <label className="block text-sm font-bold text-ink">
            Apellido
            <input
              autoComplete="family-name"
              aria-invalid={Boolean(errors.lastName)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta"
              name="lastName"
              required
            />
            {errors.lastName && (
              <span className="mt-1 block text-xs font-semibold text-terracotta">
                {errors.lastName}
              </span>
            )}
          </label>
        </div>
      )}

      <label className="block text-sm font-bold text-ink">
        Correo electrónico
        <input
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-cream px-4 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta"
          name="email"
          required
          type="email"
        />
        {errors.email && (
          <span className="mt-1 block text-xs font-semibold text-terracotta">
            {errors.email}
          </span>
        )}
      </label>

      <label className="block text-sm font-bold text-ink">
        Contraseña
        <span className="relative mt-1.5 block">
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            aria-invalid={Boolean(errors.password)}
            className="min-h-12 w-full rounded-xl border border-border bg-cream px-4 pr-20 font-normal text-ink outline-none focus-visible:outline-2 focus-visible:outline-terracotta aria-[invalid=true]:border-terracotta"
            minLength={isRegister ? 8 : undefined}
            name="password"
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute inset-y-1 right-1 min-w-16 rounded-lg px-2 text-xs font-bold text-olive hover:bg-muted"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? "Ocultar" : "Mostrar"}
          </button>
        </span>

        {isRegister && !errors.password && (
          <span className="mt-1 block text-xs font-normal text-ink/60">
            Mínimo 8 caracteres, con una letra y un número.
          </span>
        )}

        {errors.password && (
          <span className="mt-1 block text-xs font-semibold text-terracotta">
            {errors.password}
          </span>
        )}
      </label>

      {message && (
        <p
          aria-live="polite"
          className="rounded-xl bg-muted p-3 text-sm text-ink"
        >
          {message}
        </p>
      )}

      <button
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-olive px-5 font-bold text-on-brand transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
        disabled={busy}
        type="submit"
      >
        {busy
          ? "Procesando..."
          : isRegister
            ? "Crear cuenta"
            : "Ingresar"}
      </button>
    </form>
  );
}
