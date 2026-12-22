export function DemoNotice({ children = "Contenido de demostración: los nombres y datos son ficticios." }: { children?: string }) {
  return (
    <p className="rounded-xl border border-terracotta/20 bg-muted px-4 py-3 text-sm leading-relaxed text-ink/75">
      <span className="font-bold text-terracotta">Demo · </span>{children}
    </p>
  );
}
