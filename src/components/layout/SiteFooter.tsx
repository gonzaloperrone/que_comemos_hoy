import { CurrentYear } from "./CurrentYear";

const socialLinks = [
  {
    href: "https://www.instagram.com/quecomemoshoy.uy_/",
    label: "Instagram",
    icon: "instagram",
  },
  {
    href: "https://www.tiktok.com/@quecomemoshoy.uy",
    label: "TikTok",
    icon: "tiktok",
  },
] as const;

function SocialIcon({ name }: { name: (typeof socialLinks)[number]["icon"] }) {
  if (name === "instagram") {
    return (
      <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
        <rect height="18" rx="5" stroke="currentColor" strokeWidth="1.8" width="18" x="3" y="3" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.6" cy="6.6" fill="currentColor" r="1.1" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.74 4.09 1.1 1.08 2.62 1.6 4.14 1.72v3.95c-1.42-.05-2.83-.4-4.1-1.04-.55-.26-1.06-.59-1.56-.93-.01 2.92.01 5.83-.02 8.74-.08 1.4-.54 2.77-1.35 3.92-1.3 1.9-3.56 3.14-5.86 3.18-1.41.08-2.82-.3-4.02-1.04-1.99-1.2-3.38-3.4-3.59-5.72-.02-.49-.03-.99-.01-1.48.18-1.94 1.14-3.79 2.62-5.06 1.68-1.48 4.03-2.18 6.25-1.78.02 1.45-.04 2.9-.04 4.35-.97-.31-2.1-.22-2.96.38-.63.41-1.1 1.05-1.34 1.77-.2.48-.14 1.01-.13 1.52.24 1.37 1.32 2.58 2.73 2.7 1.11-.01 2.24-.65 2.85-1.58.2-.34.42-.69.43-1.1.1-1.73.06-3.46.07-5.19.01-3.91-.01-7.82.02-11.73Z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-5 pb-5 pt-9 sm:px-8 sm:pt-11 lg:px-10">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="mb-3 inline-flex rounded-full bg-cream px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-terracotta">
            Sigamos en contacto
          </span>
          <h2 className="max-w-xl text-balance font-sans text-2xl font-extrabold leading-tight tracking-tight text-olive sm:text-3xl">
            ¿Querés descubrir más lugares y conocer mis reseñas gastronómicas?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/75">
            Seguime en redes y descubrí nuevos lugares para disfrutar.
          </p>
          <p className="mt-4 font-semibold text-terracotta">@quecomemoshoy.uy_</p>

          <ul className="mt-5 flex flex-wrap justify-center gap-3">
            {socialLinks.map((social) => (
              <li key={social.label}>
                <a
                  aria-label={`Seguir Qué comemos hoy en ${social.label} (abre en una pestaña nueva)`}
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-border bg-cream px-5 font-semibold text-olive transition-colors hover:border-olive hover:bg-olive hover:text-on-brand"
                  href={social.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <SocialIcon name={social.icon} />
                  <span>{social.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 border-t border-border pt-4 text-center">
          <p className="text-sm font-medium text-ink/75">
            Qué comemos hoy <span aria-hidden="true" className="text-terracotta">·</span> Una guía para descubrir dónde comer en Uruguay.
          </p>
          <p className="mt-2 text-xs text-ink/60">
            © <CurrentYear /> Qué comemos hoy. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
