"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Clock, Flame, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DateStrip, CardSkeletons } from "@/components/tennis/shared";
import { CourtVisual, SurfaceBadge } from "@/components/tennis/visuals";
import { fetchCourts } from "@/lib/api";
import { qk } from "@/lib/api";
import { formatDateKey, formatLongDate } from "@/lib/slots";
import { useAppStore } from "@/lib/store";
import { SURFACE_LABELS } from "@/lib/types";
import { formatBRL } from "@/lib/slots";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "Boa madrugada";
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export function HomeView() {
  const user = useAppStore((s) => s.user);
  const bookingDate = useAppStore((s) => s.bookingDate);
  const setBookingDate = useAppStore((s) => s.setBookingDate);
  const selectCourt = useAppStore((s) => s.selectCourt);
  const setUserView = useAppStore((s) => s.setUserView);

  const { data: courts, isLoading } = useQuery({
    queryKey: qk.courts,
    queryFn: fetchCourts,
  });

  const effectiveDate = bookingDate || formatDateKey(new Date());

  return (
    <div className="flex flex-col gap-6">
      {/* Greeting */}
      <section className="rise-in">
        <p className="text-sm font-medium text-muted-foreground">
          {greeting()}
          {user?.name ? `, ${user.name.split(" ")[0]}` : ""} 👋
        </p>
        <h1 className="onui-title text-[1.75rem] leading-tight text-foreground mt-0.5">
          Pronto para o próximo jogo?
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{formatLongDate(effectiveDate)}</p>
      </section>

      {/* Date strip */}
      <section aria-label="Data da reserva">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5 px-0.5">
          Escolha o dia
        </h2>
        <DateStrip value={effectiveDate} onChange={setBookingDate} />
      </section>

      {/* Courts */}
      <section aria-label="Quadras disponíveis">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
            Quadras disponíveis
          </h2>
          <span className="glass-chip pill inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            <Sparkles className="size-3 text-tennis-foreground" />
            {courts?.length ?? "—"} ativas
          </span>
        </div>

        {isLoading ? (
          <CardSkeletons count={4} />
        ) : !courts || courts.length === 0 ? (
          <div className="glass rounded-[26px] p-10 text-center text-sm text-muted-foreground">
            Nenhuma quadra disponível no momento.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courts.map((court, i) => (
              <motion.article
                key={court.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                whileTap={{ scale: 0.985 }}
                className="glass inner-highlight group rounded-[26px] overflow-hidden cursor-pointer"
                onClick={() => {
                  selectCourt(court.id);
                  setUserView("home"); // stays; detail view renders over
                }}
              >
                {/* Court art */}
                <div className="relative h-36 sm:h-40 overflow-hidden">
                  <CourtVisual
                    surface={court.surface}
                    className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <SurfaceBadge surface={court.surface} />
                  </div>
                  {court.surface.toLowerCase() === "grass" && (
                    <span className="absolute top-3 right-3 pill inline-flex items-center gap-1 bg-black/35 text-white/95 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
                      <Flame className="size-3" /> Procurada
                    </span>
                  )}
                  <h3 className="absolute bottom-3 left-4 right-4 text-white font-bold text-lg leading-tight drop-shadow-md">
                    {court.name}
                  </h3>
                </div>

                {/* Meta */}
                <div className="p-4 sm:p-5 flex flex-col gap-3">
                  <p className="text-[13px] text-muted-foreground leading-snug line-clamp-2 min-h-[2.4em]">
                    {court.address || `Quadra de ${SURFACE_LABELS[court.surface.toLowerCase()]?.toLowerCase() ?? court.surface.toLowerCase()}.`}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground font-medium">por hora</p>
                      <p className="text-lg font-extrabold text-foreground tracking-tight">
                        {formatBRL(court.pricePerHour)}
                      </p>
                    </div>
                    <Button
                      size="lg"
                      className="pill h-11 px-6 rounded-full font-semibold shadow-lg shadow-primary/25"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectCourt(court.id);
                      }}
                    >
                      <Clock className="size-4" />
                      Reservar
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
