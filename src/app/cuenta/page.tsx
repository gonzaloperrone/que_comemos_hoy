import { Suspense } from "react";
import { AccountDashboard } from "@/components/features/account/AccountDashboard";

export default function AccountPage() {
  return <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-8 text-sm text-ink/65">Cargando cuenta…</div>}><AccountDashboard /></Suspense>;
}
