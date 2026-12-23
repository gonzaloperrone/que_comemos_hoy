"use client";

import { useTheme } from "./ThemeProvider";
import { Button } from "@/components/ui/Button";

export function ThemeSelector() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <Button
      variant="icon"
      aria-label={isDark ? "Cambiar al tema claro" : "Cambiar al tema oscuro"}
      aria-pressed={isDark}
      className="relative z-10 touch-manipulation border border-border bg-surface transition-[background-color,border-color,color] hover:border-terracotta/40"
      onClick={toggleTheme}
      title={isDark ? "Cambiar al tema claro" : "Cambiar al tema oscuro"}
      type="button"
    >
      <svg aria-hidden="true" className="theme-icon-sun h-5 w-5" fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
      </svg>
      <svg aria-hidden="true" className="theme-icon-moon h-5 w-5" fill="none" viewBox="0 0 24 24">
        <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      </svg>
    </Button>
  );
}
