import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { LocalActivityProvider } from "@/components/features/activity/LocalActivityProvider";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const themeInitializationScript = `(() => {
  try {
    const stored = localStorage.getItem("qch-theme");
    const choice = stored === "light" || stored === "dark" ? stored : "system";
    if (stored === "system") localStorage.removeItem("qch-theme");
    const isDark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.documentElement.dataset.themeChoice = choice;
  } catch {
    document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.themeChoice = "system";
  }
})();`;

export const metadata: Metadata = {
  title: "Qué comemos hoy",
  description: "Guía gastronómica para descubrir restaurantes y platos en Uruguay.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-UY" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} id="qch-theme-init" strategy="beforeInteractive" />
        <ThemeProvider>
          <ToastProvider>
          <LocalActivityProvider>
          <a
            className="sr-only z-50 rounded-lg bg-olive px-4 py-3 font-semibold text-on-brand focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
            href="#main-content"
          >
            Ir al contenido
          </a>
          <SiteFrame>{children}</SiteFrame>
          </LocalActivityProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
