type EmptyStateProps = {
  title: string;
  description: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-3xl border border-border bg-muted px-5 py-8 text-center shadow-sm shadow-ink/5 sm:px-8 sm:py-10">
      <span aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-xl text-terracotta">⌕</span>
      <h2 className="mt-4 text-xl font-extrabold text-olive">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink/70">{description}</p>
    </div>
  );
}
