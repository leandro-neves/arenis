"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { Providers } from "@/components/providers";
import { UserApp } from "@/components/tennis/user-app";
import { AdminApp } from "@/components/tennis/admin-app";

function AppRoot() {
  const mode = useAppStore((s) => s.mode);

  // Scroll to top whenever the app mode changes
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [mode]);

  return (
    <>
      {/* Ambient gradient background — gives the frosted glass depth */}
      <div className="ambient-bg" aria-hidden="true" />
      {mode === "admin" ? <AdminApp /> : <UserApp />}
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <AppRoot />
    </Providers>
  );
}
