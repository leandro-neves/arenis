"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck2, Home, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { useAppStore, type UserView } from "@/lib/store";
import { Brand } from "@/components/tennis/visuals";
import { HomeView } from "@/components/tennis/home-view";
import { BookingView } from "@/components/tennis/booking-view";
import { BookingsView } from "@/components/tennis/bookings-view";
import { ProfileView } from "@/components/tennis/profile-view";
import { cn } from "@/lib/utils";

const NAV: { id: UserView; label: string; icon: React.ElementType }[] = [
  { id: "home", label: "Início", icon: Home },
  { id: "bookings", label: "Reservas", icon: CalendarCheck2 },
  { id: "profile", label: "Perfil", icon: UserRound },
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

export function UserApp() {
  const userView = useAppStore((s) => s.userView);
  const setUserView = useAppStore((s) => s.setUserView);
  const selectedCourtId = useAppStore((s) => s.selectedCourtId);
  const selectCourt = useAppStore((s) => s.selectCourt);

  // When a court is selected, show the booking flow
  const showBooking = userView === "home" && !!selectedCourtId;

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header — frosted */}
      <header className="sticky top-0 z-30 glass-nav border-t-0 border-x-0" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {showBooking ? (
            <button
              type="button"
              onClick={() => selectCourt(null)}
              className="flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Voltar
            </button>
          ) : (
            <Brand />
          )}

          {/* Desktop nav pills */}
          <nav className="hidden md:flex items-center gap-1 glass-chip pill p-1" aria-label="Navegação principal">
            {NAV.map((item) => {
              const active = userView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setUserView(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "pill px-4 py-1.5 text-sm font-semibold flex items-center gap-1.5 transition-all",
                    active
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <ThemeToggle />
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-28 md:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={showBooking ? `booking-${selectedCourtId}` : userView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {showBooking ? (
              <BookingView courtId={selectedCourtId} />
            ) : userView === "bookings" ? (
              <BookingsView />
            ) : userView === "profile" ? (
              <ProfileView />
            ) : (
              <HomeView />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom nav — mobile only, frosted (One UI style) */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 glass-nav safe-bottom-nav"
      >
        <div className="mx-auto max-w-md px-6 pt-2 pb-1 flex items-center justify-around">
          {NAV.map((item) => {
            const active = !showBooking && userView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (showBooking) selectCourt(null);
                  setUserView(item.id);
                }}
                aria-current={active ? "page" : undefined}
                className="relative flex flex-col items-center gap-0.5 px-5 py-1.5 min-h-[44px] justify-center"
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 pill bg-primary/12 border border-primary/15"
                    transition={{ type: "spring", damping: 28, stiffness: 350 }}
                  />
                )}
                <item.icon
                  className={cn(
                    "relative z-10 size-[22px] transition-colors",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span
                  className={cn(
                    "relative z-10 text-[10.5px] font-semibold transition-colors",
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
