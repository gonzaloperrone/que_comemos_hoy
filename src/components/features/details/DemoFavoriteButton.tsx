"use client";

import { useState } from "react";

export function DemoFavoriteButton({ name }: { name: string }) {
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <button
        aria-pressed={saved}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-offset-2 ${saved ? "border-terracotta bg-terracotta/10 text-terracotta" : "border-olive/25 bg-surface text-olive hover:border-olive"}`}
        onClick={() => setSaved((value) => !value)}
        type="button"
      >
        <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
        {saved ? "En favoritos de muestra" : `Guardar ${name} en favoritos`}
      </button>
      <p aria-live="polite" className="mt-1.5 text-xs text-ink/60">{saved ? "Este cambio solo se ve en esta pantalla; no se guarda." : "Favoritos de demostración, sin persistencia."}</p>
    </div>
  );
}
