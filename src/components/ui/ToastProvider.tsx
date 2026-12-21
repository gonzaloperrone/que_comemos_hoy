"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type ToastType = "success" | "info" | "error";
type ToastMessage = { id: number; text: string; type: ToastType };
type ToastContextValue = { showToast: (text: string, type?: ToastType) => void };
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);
  const showToast = useCallback((text: string, type: ToastType = "info") => {
    if (timer.current) clearTimeout(timer.current);
    const id = ++nextId.current;
    setToast({ id, text, type });
    timer.current = setTimeout(() => setToast((current) => current?.id === id ? null : current), 3600);
  }, []);
  const closeToast = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const value = useMemo(() => ({ showToast }), [showToast]);

  return <ToastContext.Provider value={value}>{children}<div aria-atomic="true" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom)+0.75rem)] z-[80] mx-auto max-w-sm lg:inset-x-auto lg:right-5 lg:top-24 lg:bottom-auto">{toast && <div className={`toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 text-sm font-semibold shadow-lg shadow-ink/10 ${toast.type === "success" ? "border-olive/25 bg-olive/10 text-olive" : toast.type === "error" ? "border-terracotta/30 bg-terracotta/10 text-terracotta" : "border-border bg-surface text-ink"}`} key={toast.id} role={toast.type === "error" ? "alert" : "status"}><span className="min-w-0 flex-1">{toast.text}</span><button aria-label="Cerrar notificación" className="-mr-1 -mt-1 inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-current/70 hover:bg-muted hover:text-current focus-visible:outline-offset-[-2px]" onClick={closeToast} type="button"><span aria-hidden="true">×</span></button></div>}</div></ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe usarse dentro de ToastProvider.");
  return context;
}
