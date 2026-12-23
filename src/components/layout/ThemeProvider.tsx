"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type ThemeChoice = "light" | "dark" | "system";
type ThemeContextValue = { isDark: boolean; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);
const storageKey = "qch-theme";

function readThemeChoice(): ThemeChoice {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Keep this tab functional if storage is unavailable.
  }
  return "system";
}

function applyTheme(choice: ThemeChoice, systemPrefersDark: boolean) {
  const theme = choice === "system" ? (systemPrefersDark ? "dark" : "light") : choice;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themeChoice = choice;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  const choiceRef = useRef<ThemeChoice>("system");
  const isDark = choice === "dark" || (choice === "system" && systemPrefersDark);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const initialChoice = readThemeChoice();
    const initialSystemTheme = media.matches;
    choiceRef.current = initialChoice;
    applyTheme(initialChoice, initialSystemTheme);
    let active = true;
    queueMicrotask(() => {
      if (!active || choiceRef.current !== initialChoice) return;
      setChoice(initialChoice);
      setSystemPrefersDark(initialSystemTheme);
    });

    const onSystemThemeChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
      if (choiceRef.current === "system") applyTheme("system", event.matches);
    };
    const onStorageChange = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      const nextChoice = readThemeChoice();
      choiceRef.current = nextChoice;
      setChoice(nextChoice);
      applyTheme(nextChoice, media.matches);
    };

    media.addEventListener("change", onSystemThemeChange);
    window.addEventListener("storage", onStorageChange);
    return () => {
      active = false;
      media.removeEventListener("change", onSystemThemeChange);
      window.removeEventListener("storage", onStorageChange);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    // Read the already-applied document theme so the first tap also agrees
    // with the pre-hydration system preference.
    const currentIsDark = document.documentElement.dataset.theme === "dark";
    const nextChoice: Exclude<ThemeChoice, "system"> = currentIsDark ? "light" : "dark";
    choiceRef.current = nextChoice;
    setChoice(nextChoice);
    try {
      window.localStorage.setItem(storageKey, nextChoice);
    } catch {
      // The active tab keeps the selected preference in React state.
    }
    applyTheme(nextChoice, systemPrefersDark);
  }, [systemPrefersDark]);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme debe usarse dentro de ThemeProvider.");
  return context;
}
