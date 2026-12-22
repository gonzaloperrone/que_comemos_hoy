"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNavigation } from "./BottomNavigation";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <>
      {!isAdmin && <SiteHeader />}
      <main className={`min-h-0 flex-1 ${isAdmin ? "pb-0" : "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0"}`} id="main-content">
        {isAdmin ? children : <div className="route-enter" key={pathname}>{children}</div>}
      </main>
      {!isAdmin && <SiteFooter />}
      {!isAdmin && <BottomNavigation />}
    </>
  );
}
