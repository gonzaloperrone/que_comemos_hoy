"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type ThemeChoice = "light" | "dark" | "system";

type ThemeContextValue = {
  isDark: boolean;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const storageKey = "qch-theme";
const changeEvent = "qch-theme-change";
let memoryChoice: ThemeChoice = "system";

function isThemeChoice(value: string | null): value is ThemeChoice {
  return value === "light" || value === "dark" || value === "system";
}

function applyTheme(choice: ThemeChoice, systemPrefersDark: boolean) {
  const theme = choice === "system" ? (systemPrefersDark ? "dark" : "light") : choice;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themeChoice = choice;
}

function getChoiceSnapshot(): ThemeChoice {
  try {
    const storedChoice = window.localStorage.getItem(storageKey);
    if (isThemeChoice(storedChoice)) return storedChoice;
  } catch {
    // Fall back to this-tab state when local storage is unavailable.
  }
  return memoryChoice;
}

function subscribeToChoice(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

function updateChoice(choice: Exclude<ThemeChoice, "system">) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(storageKey, choice);
  } catch {
    // The theme still works for this tab when storage is blocked.
  }
  window.dispatchEvent(new Event(changeEvent));
}

function subscribeToSystemTheme(callback: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSystemThemeSnapshot() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const choice = useSyncExternalStore(subscribeToChoice, getChoiceSnapshot, (): ThemeChoice => "system");
  const systemPrefersDark = useSyncExternalStore(subscribeToSystemTheme, getSystemThemeSnapshot, () => false);
  const isDark = choice === "dark" || (choice === "system" && systemPrefersDark);

  useEffect(() => {
    applyTheme(choice, systemPrefersDark);
  }, [choice, systemPrefersDark]);

  const toggleTheme = useCallback(() => {
    updateChoice(isDark ? "light" : "dark");
  }, [isDark]);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme debe usarse dentro de ThemeProvider.");
  return context;
}
