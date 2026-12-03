"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Sun,
  Unplug,
} from "lucide-react";
import { AdminLogin } from "@/components/tennis/admin-login";
import { AdminDashboard } from "@/components/tennis/admin-dashboard";
import { AdminReservations } from "@/components/tennis/admin-reservations";
import { AdminCourts } from "@/components/tennis/admin-courts";
import { AdminSettings } from "@/components/tennis/admin-settings";
import { Brand } from "@/components/tennis/visuals";
import { useAppStore, type AdminView } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV: { id: AdminView; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Painel", icon: LayoutDashboard },
  { id: "reservations", label: "Reservas", icon: CalendarCheck2 },
  { id: "courts", label: "Quadras", icon: Unplug },
  { id: "settings", label: "Ajustes", icon: Settings },
];

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label="Alternar tema"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="glass-chip grid size-10 place-items-center rounded-full text-foreground hover:border-primary/40 transition-colors"
    >
      <Sun className="size-4.5 hidden dark:block" />
      <Moon className="size-4.5 dark:hidden" />
    </button>
  );
}

export function AdminApp() {
  const adminPin = useAppStore((s) => s.adminPin);
  const setAdminPin = useAppStore((s) => s.setAdminPin);
  const adminView = useAppStore((s) => s.adminView);
  const setAdminView = useAppStore((s) => s.setAdminView);
  const setMode = useAppStore((s) => s.setMode);

  if (!adminPin) return <AdminLogin />;

  const content = (
    <AnimatePresence mode="wait">
      <motion.div
        key={adminView}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        {adminView === "dashboard" && <AdminDashboard pin={adminPin} />}
        {adminView === "reservations" && <AdminReservations pin={adminPin} />}
        {adminView === "courts" && <AdminCourts pin={adminPin} />}
        {adminView === "settings" && <AdminSettings pin={adminPin} />}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-2 p-4 sticky top-0 h-dvh">
        <div className="glass inner-highlight rounded-[26px] p-5 flex flex-col gap-6 h-full">
          <div className="flex flex-col gap-6">
            <Brand />
            <nav className="flex flex-col gap-1.5" aria-label="Navegação do painel">
              {NAV.map((item) => {
                const active = adminView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setAdminView(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-[18px] px-4 py-3 text-sm font-semibold transition-all",
                      active
                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/40 dark:hover:bg-white/5"
                    )}
                  >
                    <item.icon className="size-4.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto flex flex-col gap-1.5">
            <div className="glass-chip rounded-[18px] px-4 py-3 flex items-center gap-3">
              <div className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary onui-title text-xs">
                AD
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-foreground leading-tight">Administrador</p>
                <p className="text-[11px] text-muted-foreground">sessão ativa</p>
              </div>
            </div>
            <button
              onClick={() => {
                setAdminPin(null);
                setMode("user");
              }}
              className="flex items-center gap-3 rounded-[18px] px-4 py-3 text-sm font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/8 transition-colors"
            >
              <LogOut className="size-4.5" />
              Sair do painel
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 glass-nav border-t-0 border-x-0" style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="lg:hidden">
              <Brand compact />
              <span className="onui-title text-lg text-foreground ml-1.5">admin</span>
            </div>
            <p className="hidden lg:block text-sm font-semibold text-muted-foreground">
              Painel administrativo — <span className="text-foreground">quadra.</span>
            </p>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => {
                  setAdminPin(null);
                  setMode("user");
                }}
                aria-label="Sair do painel"
                className="glass-chip grid size-10 place-items-center rounded-full text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
              >
                <LogOut className="size-4.5" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 pt-5 pb-28 lg:pb-10 mx-auto w-full max-w-6xl">{content}</main>
      </div>

      {/* Bottom nav — mobile */}
      <nav
        aria-label="Navegação do painel"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 glass-nav safe-bottom-nav"
      >
        <div className="mx-auto max-w-lg px-4 pt-2 pb-1 flex items-center justify-around">
          {NAV.map((item) => {
            const active = adminView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setAdminView(item.id)}
                aria-current={active ? "page" : undefined}
                className="relative flex flex-col items-center gap-0.5 px-4 py-1.5 min-h-[44px] justify-center"
              >
                {active && (
                  <motion.span
                    layoutId="admin-nav-pill"
                    className="absolute inset-0 pill bg-primary/12 border border-primary/15"
                    transition={{ type: "spring", damping: 28, stiffness: 350 }}
                  />
                )}
                <item.icon
                  className={cn(
                    "relative z-10 size-[21px] transition-colors",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span
                  className={cn(
                    "relative z-10 text-[10px] font-semibold transition-colors",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
