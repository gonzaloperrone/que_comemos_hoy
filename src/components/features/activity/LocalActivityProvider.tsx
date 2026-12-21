"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type ContentKind = "restaurant" | "recipe" | "market";
export type FavoriteItem = { kind: ContentKind; slug: string; name: string; addedAt: string };
export type DemoSession = { role: "member" | "admin"; email: string; name: string; createdAt: string; avatarUrl?: string };
type ActivityContextValue = {
  session: DemoSession | null;
  favorites: FavoriteItem[];
  toggleFavorite: (item: Omit<FavoriteItem, "addedAt">) => void;
  startDemoSession: (user: { email: string; name?: string }) => void;
  updateDemoName: (name: string) => void;
  endDemoSession: () => void;
};

const sessionKey = "qch-demo-session";
const profilesKey = "qch-demo-profiles";
const eventName = "qch-demo-account-change";
const emptyFavorites = "[]";
const Context = createContext<ActivityContextValue | null>(null);
const memory = new Map<string, string>();
let memorySessionSnapshot: string | null = null;

function readSessionSnapshot() {
  try {
    memorySessionSnapshot = window.localStorage.getItem(sessionKey);
    return memorySessionSnapshot;
  } catch { return memorySessionSnapshot; }
}
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(eventName, callback); window.removeEventListener("storage", callback); };
}
function parseSession(snapshot: string | null): DemoSession | null {
  try {
    const value = snapshot ? JSON.parse(snapshot) as Partial<DemoSession> : null;
    if (!value || (value.role !== "member" && value.role !== "admin") || typeof value.email !== "string") return null;
    const avatarUrl = typeof value.avatarUrl === "string" && /^https?:\/\//i.test(value.avatarUrl) ? value.avatarUrl : undefined;
    return { role: value.role, email: value.email, name: typeof value.name === "string" ? value.name : "Mi cuenta", createdAt: typeof value.createdAt === "string" ? value.createdAt : "", ...(avatarUrl ? { avatarUrl } : {}) };
  } catch { return null; }
}
function favoritesKey(email: string) {
  return `qch-demo-favorites:${email.trim().toLocaleLowerCase("es-UY")}`;
}
function readFavoritesSnapshot(email: string | null) {
  if (!email) return emptyFavorites;
  const key = favoritesKey(email);
  try { return window.localStorage.getItem(key) ?? memory.get(key) ?? emptyFavorites; } catch { return memory.get(key) ?? emptyFavorites; }
}
function parseFavorites(snapshot: string): FavoriteItem[] {
  try { const value = JSON.parse(snapshot) as unknown; return Array.isArray(value) ? value as FavoriteItem[] : []; } catch { return []; }
}
function writeFavorites(email: string, favorites: FavoriteItem[]) {
  const key = favoritesKey(email);
  const snapshot = JSON.stringify(favorites);
  memory.set(key, snapshot);
  try { window.localStorage.setItem(key, snapshot); } catch { /* El estado de muestra permanece en memoria en esta pestaña. */ }
  window.dispatchEvent(new Event(eventName));
}

export function LocalActivityProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Remove the former shared store, which could contain visitor searches and favorites.
    try { window.localStorage.removeItem("qch-local-activity"); } catch { /* Ignorar si el almacenamiento está bloqueado. */ }
  }, []);
  const sessionSnapshot = useSyncExternalStore(subscribe, readSessionSnapshot, () => null);
  const session = useMemo(() => parseSession(sessionSnapshot), [sessionSnapshot]);
  const email = session?.email ?? null;
  const getFavorites = useCallback(() => readFavoritesSnapshot(email), [email]);
  const favoriteSnapshot = useSyncExternalStore(subscribe, getFavorites, () => emptyFavorites);
  const favorites = useMemo(() => session ? parseFavorites(favoriteSnapshot) : [], [session, favoriteSnapshot]);

  const startDemoSession = useCallback((user: { email: string; name?: string }) => {
    const email = user.email.trim().toLocaleLowerCase("es-UY");
    let profiles: Record<string, { name: string; createdAt: string }> = {};
    try { profiles = JSON.parse(window.localStorage.getItem(profilesKey) ?? "{}"); } catch { profiles = {}; }
    const existing = profiles[email];
    const createdAt = existing?.createdAt ?? new Date().toISOString();
    const name = user.name?.trim() || existing?.name || "Mi cuenta";
    const value: DemoSession = { role: "member", email, name, createdAt };
    if (user.name?.trim() || !existing) {
      profiles[email] = { name, createdAt };
      try { window.localStorage.setItem(profilesKey, JSON.stringify(profiles)); } catch { /* El perfil no se conserva al cerrar esta pestaña. */ }
    }
    memorySessionSnapshot = JSON.stringify(value);
    try { window.localStorage.setItem(sessionKey, memorySessionSnapshot); } catch { /* La sesión visual funciona en esta pestaña. */ }
    window.dispatchEvent(new Event(eventName));
  }, []);
  const endDemoSession = useCallback(() => {
    memorySessionSnapshot = null;
    try { window.localStorage.removeItem(sessionKey); } catch { /* No hay datos del servidor que cerrar. */ }
    window.dispatchEvent(new Event(eventName));
  }, []);
  const updateDemoName = useCallback((name: string) => {
    const current = parseSession(readSessionSnapshot());
    if (!current) return;
    memorySessionSnapshot = JSON.stringify({ ...current, name: name.trim() || current.email });
    try {
      const profiles = JSON.parse(window.localStorage.getItem(profilesKey) ?? "{}") as Record<string, { name: string; createdAt: string }>;
      profiles[current.email] = { name: name.trim() || "Mi cuenta", createdAt: current.createdAt };
      window.localStorage.setItem(profilesKey, JSON.stringify(profiles));
    } catch { /* Actualización local de demostración. */ }
    try { window.localStorage.setItem(sessionKey, memorySessionSnapshot); } catch { /* Cambio visual solo para esta pestaña. */ }
    window.dispatchEvent(new Event(eventName));
  }, []);
  const toggleFavorite = useCallback((item: Omit<FavoriteItem, "addedAt">) => {
    if (!session || (session.role !== "member" && session.role !== "admin")) return;
    const current = parseFavorites(readFavoritesSnapshot(session.email));
    const exists = current.some((favorite) => favorite.kind === item.kind && favorite.slug === item.slug);
    writeFavorites(session.email, exists ? current.filter((favorite) => !(favorite.kind === item.kind && favorite.slug === item.slug)) : [...current, { ...item, addedAt: new Date().toISOString() }]);
  }, [session]);

  const value = useMemo(() => ({ session, favorites, toggleFavorite, startDemoSession, updateDemoName, endDemoSession }), [session, favorites, toggleFavorite, startDemoSession, updateDemoName, endDemoSession]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocalActivity() {
  const context = useContext(Context);
  if (!context) throw new Error("useLocalActivity debe usarse dentro de LocalActivityProvider.");
  return context;
}
