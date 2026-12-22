import Link from "next/link";

export function BrandWordmark() {
  return (
    <Link
      aria-label="Qué comemos hoy, ir al inicio"
      className="inline-flex min-h-11 items-center rounded-xl text-olive transition-colors hover:text-terracotta"
      href="/"
    >
      <span className="font-sans text-lg font-extrabold leading-tight tracking-[-0.04em] sm:text-xl">
        Qué comemos <span className="text-terracotta">hoy</span>
      </span>
    </Link>
  );
}
