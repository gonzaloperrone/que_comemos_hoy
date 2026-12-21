import Link from "next/link";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  tone?: "olive" | "terracotta" | "sage";
};

export function SectionHeading({ id, title, description, href, linkLabel, tone = "olive" }: SectionHeadingProps) {
  const toneClass = { olive: "text-olive", terracotta: "text-terracotta", sage: "text-sage" }[tone];
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-border/80 pb-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:pb-5">
      <div>
        <h2 className={`text-balance font-sans text-2xl font-extrabold tracking-tight ${toneClass} sm:text-3xl`} id={id}>
          {title}
        </h2>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70 sm:text-base">{description}</p>}
      </div>
      {href && linkLabel && (
        <Link
          className="inline-flex min-h-11 w-fit items-center rounded-xl px-3 font-bold text-terracotta transition-colors hover:bg-surface hover:text-olive"
          href={href}
        >
          {linkLabel}
          <span aria-hidden="true" className="ml-2">→</span>
        </Link>
      )}
    </div>
  );
}
