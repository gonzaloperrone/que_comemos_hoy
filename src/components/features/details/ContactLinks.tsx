import type { DemoContactLinks } from "@/data/mock/location";

type ContactLinksProps = {
  links?: DemoContactLinks;
  emptyMessage: string;
};

function safeHttpUrl(value: string | undefined, allowedHost: RegExp) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && allowedHost.test(url.hostname) ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function ContactLinks({ links, emptyMessage }: ContactLinksProps) {
  const instagramUrl = safeHttpUrl(links?.instagramUrl, /(^|\.)instagram\.com$/i);
  const whatsappUrl = safeHttpUrl(links?.whatsappUrl, /(^|\.)wa\.me$|(^|\.)whatsapp\.com$/i);
  const websiteUrl = safeHttpUrl(links?.websiteUrl, /.+\..+/);
  const directionsUrl = safeHttpUrl(links?.directionsUrl, /(^|\.)google\.com$|(^|\.)apple\.com$/i);
  const phone = links?.phone?.replace(/[^+\d]/g, "");
  const phoneUrl = phone && /^\+?\d{8,15}$/.test(phone) ? `tel:${phone}` : undefined;
  const availableLinks = [
    instagramUrl && { label: "Instagram", href: instagramUrl },
    websiteUrl && { label: "Sitio web", href: websiteUrl },
    whatsappUrl && { label: "WhatsApp", href: whatsappUrl },
    phoneUrl && { label: "Llamar", href: phoneUrl },
    directionsUrl && { label: "Cómo llegar", href: directionsUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link));

  if (availableLinks.length === 0) return <p className="mt-1 text-sm leading-relaxed text-ink/65">{emptyMessage}</p>;

  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {availableLinks.map((link) => (
        <li key={link.label}>
          <a className="inline-flex min-h-10 items-center rounded-xl border border-olive/20 bg-surface px-3 text-sm font-bold text-olive hover:border-olive focus-visible:outline-offset-2" href={link.href} rel="noreferrer" target={link.href.startsWith("tel:") ? undefined : "_blank"}>{link.label}</a>
        </li>
      ))}
    </ul>
  );
}
