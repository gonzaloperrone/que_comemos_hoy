"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type ContentKind = "restaurant" | "recipe" | "market";
export type AccountSession = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  role: "member" | "admin";
  createdAt: string;
  avatarUrl?: string;
  authProvider: string;
};
export type FavoriteItem = {
  id: string;
  contentId: string;
  kind: ContentKind;
  slug: string;
  name: string;
  addedAt: string;
};
export type FavoriteToggleResult = "saved" | "removed" | "unavailable" | "error";
export type AccountError = "connection" | "profile" | "role" | "favorites" | "expired";

type ActivityContextValue = {
  session: AccountSession | null;
  favorites: FavoriteItem[];
  loading: boolean;
  accountErrors: AccountError[];
  retryingIssue: AccountError | null;
  favoritesLoading: boolean;
  toggleFavorite: (item: { kind: ContentKind; slug: string; name: string }) => Promise<FavoriteToggleResult>;
  updateProfile: (firstName: string, lastName: string) => Promise<boolean>;
  reauthenticate: (password: string) => Promise<boolean>;
  clearAfterAccountDeletion: () => Promise<void>;
  signOut: () => Promise<boolean>;
  refresh: () => Promise<void>;
  retryAccountIssue: (issue: AccountError) => Promise<void>;
};

const Context = createContext<ActivityContextValue | null>(null);

async function withTimeout<T>(promise: PromiseLike<T>, milliseconds = 10000): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("request_timeout")), milliseconds);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

function displayName(firstName: string, lastName: string) {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
}

function publicAvatar(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function profileFallback(user: User): AccountSession {
  const firstName = typeof user.user_metadata.first_name === "string" ? user.user_metadata.first_name : "";
  const lastName = typeof user.user_metadata.last_name === "string" ? user.user_metadata.last_name : "";
  return {
    id: user.id,
    email: user.email ?? "",
    firstName,
    lastName,
    name: displayName(firstName, lastName) || user.email || "Mi cuenta",
    role: "member",
    createdAt: user.created_at,
    avatarUrl: publicAvatar(user.user_metadata.avatar_url ?? user.user_metadata.picture),
    authProvider: typeof user.app_metadata.provider === "string" ? user.app_metadata.provider : "unknown",
  };
}

export function ActivityProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [accountErrors, setAccountErrors] = useState<AccountError[]>([]);
  const [retryingIssue, setRetryingIssue] = useState<AccountError | null>(null);
  const requestId = useRef(0);

  const readFavorites = useCallback(async (userId: string): Promise<FavoriteItem[] | null> => {
    try {
      const { data: rows, error } = await withTimeout(supabase
        .from("favorites")
        .select("id,restaurant_id,recipe_id,market_id,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }));
      if (error || !rows) return null;
      if (rows.length === 0) return [];

      const ids = {
        restaurant: rows.flatMap((row) => row.restaurant_id ? [row.restaurant_id] : []),
        recipe: rows.flatMap((row) => row.recipe_id ? [row.recipe_id] : []),
        market: rows.flatMap((row) => row.market_id ? [row.market_id] : []),
      };
      const [restaurants, recipes, markets] = await withTimeout(Promise.all([
        ids.restaurant.length ? supabase.from("restaurants").select("id,slug,name").in("id", ids.restaurant) : Promise.resolve({ data: [], error: null }),
        ids.recipe.length ? supabase.from("recipes").select("id,slug,name").in("id", ids.recipe) : Promise.resolve({ data: [], error: null }),
        ids.market.length ? supabase.from("markets").select("id,slug,name").in("id", ids.market) : Promise.resolve({ data: [], error: null }),
      ]));
      if (restaurants.error || recipes.error || markets.error) return null;

      const content = new Map<string, { kind: ContentKind; slug: string; name: string }>();
      for (const item of restaurants.data ?? []) content.set(item.id, { kind: "restaurant", slug: item.slug, name: item.name });
      for (const item of recipes.data ?? []) content.set(item.id, { kind: "recipe", slug: item.slug, name: item.name });
      for (const item of markets.data ?? []) content.set(item.id, { kind: "market", slug: item.slug, name: item.name });
      return rows.flatMap((row) => {
        const contentId = row.restaurant_id ?? row.recipe_id ?? row.market_id;
        if (!contentId) return [];
        const item = content.get(contentId);
        return item ? [{ id: row.id, contentId, ...item, addedAt: row.created_at }] : [];
      });
    } catch {
      return null;
    }
  }, [supabase]);

  const loadAccount = useCallback(async (user: User | null) => {
    const currentRequest = ++requestId.current;
    if (!user) {
      setSession(null);
      setFavorites([]);
      setAccountErrors([]);
      setFavoritesLoading(false);
      setLoading(false);
      return;
    }

    const fallback = profileFallback(user);
    setSession(fallback);
    setFavoritesLoading(true);
    const issues: AccountError[] = [];
    const [profileResult, roleResult] = await Promise.all([
      withTimeout(supabase.from("profiles").select("first_name,last_name,created_at").eq("id", user.id).maybeSingle())
        .then((result) => ({ data: result.data, failed: Boolean(result.error) }))
        .catch(() => ({ data: null, failed: true })),
      withTimeout(supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle())
        .then((result) => ({ data: result.data, failed: Boolean(result.error) }))
        .catch(() => ({ data: null, failed: true })),
    ]);
    if (currentRequest !== requestId.current) return;

    if (profileResult.failed) issues.push("profile");
    if (roleResult.failed) issues.push("role");
    const firstName = profileResult.data?.first_name ?? fallback.firstName;
    const lastName = profileResult.data?.last_name ?? fallback.lastName;
    setSession({
      ...fallback,
      firstName,
      lastName,
      name: displayName(firstName, lastName) || fallback.name,
      createdAt: profileResult.data?.created_at ?? fallback.createdAt,
      role: roleResult.data?.role === "admin" ? "admin" : "member",
    });

    const saved = await readFavorites(user.id);
    if (currentRequest !== requestId.current) return;
    if (saved === null) {
      issues.push("favorites");
      setFavorites([]);
    } else {
      setFavorites(saved);
    }
    setAccountErrors(issues);
    setFavoritesLoading(false);
    setLoading(false);
  }, [readFavorites, supabase]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setAccountErrors([]);
    try {
      const { data, error } = await withTimeout(supabase.auth.getUser());
      if (error) {
        if (error.name === "AuthSessionMissingError") {
          await loadAccount(null);
          return;
        }
        setAccountErrors([error.status === 401 ? "expired" : "connection"]);
        setSession(null);
        setFavorites([]);
        setFavoritesLoading(false);
        setLoading(false);
        return;
      }
      await loadAccount(data.user);
    } catch {
      setAccountErrors(["connection"]);
      setFavoritesLoading(false);
      setLoading(false);
    }
  }, [loadAccount, supabase]);

  const retryAccountIssue = useCallback(async (issue: AccountError) => {
    if (issue === "connection" || issue === "expired") {
      await refresh();
      return;
    }
    if (!session) return;
    setRetryingIssue(issue);
    try {
      if (issue === "profile") {
        const { data, error } = await withTimeout(supabase.from("profiles").select("first_name,last_name,created_at").eq("id", session.id).maybeSingle());
        if (error || !data) throw new Error("profile_unavailable");
        setSession((previous) => previous ? { ...previous, firstName: data.first_name, lastName: data.last_name, name: displayName(data.first_name, data.last_name) || previous.name, createdAt: data.created_at } : previous);
      } else if (issue === "role") {
        const { data, error } = await withTimeout(supabase.from("user_roles").select("role").eq("user_id", session.id).maybeSingle());
        if (error) throw new Error("role_unavailable");
        setSession((previous) => previous ? { ...previous, role: data?.role === "admin" ? "admin" : "member" } : previous);
      } else {
        setFavoritesLoading(true);
        const saved = await readFavorites(session.id);
        if (saved === null) throw new Error("favorites_unavailable");
        setFavorites(saved);
        setFavoritesLoading(false);
      }
      setAccountErrors((previous) => previous.filter((current) => current !== issue));
    } catch {
      // Keep the issue visible so the person can retry this specific query again.
    } finally {
      setRetryingIssue(null);
      if (issue === "favorites") setFavoritesLoading(false);
    }
  }, [readFavorites, refresh, session, supabase]);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, authSession) => {
      if (!active) return;
      setLoading(true);
      queueMicrotask(() => {
        if (active) void loadAccount(authSession?.user ?? null);
      });
    });
    queueMicrotask(() => {
      if (active) void refresh();
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadAccount, refresh, supabase]);

  const toggleFavorite = useCallback(async ({ kind, slug }: { kind: ContentKind; slug: string; name: string }): Promise<FavoriteToggleResult> => {
    if (!session) return "error";
    const table = kind === "restaurant" ? "restaurants" : kind === "recipe" ? "recipes" : "markets";
    const foreignKey = kind === "restaurant" ? "restaurant_id" : kind === "recipe" ? "recipe_id" : "market_id";
    const { data: content, error: lookupError } = await supabase.from(table).select("id").eq("slug", slug).maybeSingle();
    if (lookupError) return "error";
    if (!content) return "unavailable";

    const existing = favorites.find((favorite) => favorite.kind === kind && favorite.contentId === content.id);
    if (existing) {
      const { error } = await supabase.from("favorites").delete().eq("id", existing.id).eq("user_id", session.id);
      if (error) return "error";
      await refresh();
      return "removed";
    }

    const { error } = await supabase.from("favorites").insert({ user_id: session.id, [foreignKey]: content.id });
    if (error) return "error";
    await refresh();
    return "saved";
  }, [favorites, refresh, session, supabase]);

  const updateProfile = useCallback(async (firstName: string, lastName: string) => {
    if (!session) return false;
    const { error } = await supabase.from("profiles").update({ first_name: firstName.trim(), last_name: lastName.trim() }).eq("id", session.id);
    if (error) return false;
    await refresh();
    return true;
  }, [refresh, session, supabase]);

  const reauthenticate = useCallback(async (password: string) => {
    if (!session || session.authProvider !== "email" || !session.email) return false;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: session.email, password });
      return !error && data.user?.id === session.id && Boolean(data.session);
    } catch {
      return false;
    }
  }, [session, supabase]);

  const clearAfterAccountDeletion = useCallback(async () => {
    try {
      await supabase.auth.signOut({ scope: "local" });
    } finally {
      requestId.current += 1;
      setSession(null);
      setFavorites([]);
      setAccountErrors([]);
      setFavoritesLoading(false);
      setLoading(false);
    }
  }, [supabase]);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) await refresh();
    return !error;
  }, [refresh, supabase]);

  const value = useMemo(() => ({ session, favorites, loading, accountErrors, retryingIssue, favoritesLoading, toggleFavorite, updateProfile, reauthenticate, clearAfterAccountDeletion, signOut, refresh, retryAccountIssue }), [session, favorites, loading, accountErrors, retryingIssue, favoritesLoading, toggleFavorite, updateProfile, reauthenticate, clearAfterAccountDeletion, signOut, refresh, retryAccountIssue]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useActivity() {
  const context = useContext(Context);
  if (!context) throw new Error("useActivity debe usarse dentro de ActivityProvider.");
  return context;
}
