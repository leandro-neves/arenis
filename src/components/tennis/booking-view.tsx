"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Info,
  Loader2,
  Lock,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AuthForm } from "@/components/tennis/auth-form";
import { DateStrip } from "@/components/tennis/shared";
import { CourtVisual, SurfaceBadge, TennisBall } from "@/components/tennis/visuals";
import { createReservation, fetchCourts, fetchReservationsWithBlocks, qk } from "@/lib/api";
import { formatBRL, formatDateKey, isSlotPast, minutesToTime, timeToMinutes, courtSlotMinutes, allowedSlotsForDate } from "@/lib/slots";
import { useAppStore } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";

type SlotState = "available" | "booked" | "blocked" | "past";

export function BookingView({ courtId }: { courtId: string }) {
  const queryClient = useQueryClient();
  const selectCourt = useAppStore((s) => s.selectCourt);
  const bookingDate = useAppStore((s) => s.bookingDate);
  const setBookingDate = useAppStore((s) => s.setBookingDate);
  const user = useAppStore((s) => s.user);
  const setUserView = useAppStore((s) => s.setUserView);

  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const effectiveDate = bookingDate || formatDateKey(new Date());

  const { data: courts } = useQuery({ queryKey: qk.courts, queryFn: fetchCourts });
  const court = courts?.find((c) => c.id === courtId);

  const { data: agenda, isLoading: loadingSlots } = useQuery({
    queryKey: qk.reservations({ courtId, date: effectiveDate }),
    queryFn: () => fetchReservationsWithBlocks({ courtId, date: effectiveDate }),
    enabled: !!courtId,
  });
  const reservations = agenda?.reservations ?? [];

  const slotMinutes = court ? courtSlotMinutes(court) : 90;
  const slots = useMemo(
    () => (court ? allowedSlotsForDate(court, effectiveDate) : []),
    [court, effectiveDate]
  );

  // Bloqueios de agenda (dia inteiro ou por slot)
  const wholeDayBlocked = (agenda?.blockedSlots ?? []).some((b) => b.startTime === null);
  const blockByStart = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const b of agenda?.blockedSlots ?? []) {
      if (b.startTime !== null) map.set(b.startTime, b.reason);
    }
    return map;
  }, [agenda]);

  function slotState(s: string): SlotState {
    if (isSlotPast(effectiveDate, s)) return "past";
    if (wholeDayBlocked || blockByStart.has(s)) return "blocked";
    const sStart = timeToMinutes(s);
    const sEnd = sStart + slotMinutes;
    if (
      reservations.some((r) => timeToMinutes(r.startTime) < sEnd && timeToMinutes(r.endTime) > sStart)
    ) {
      return "booked";
    }
    return "available";
  }

  function toggleSlot(s: string) {
    setSelectedSlots((prev) => {
      if (prev.includes(s)) return prev.filter((x) => x !== s);
      const next = [...prev, s];
      // mantém apenas slots conectados ao novo (seleção precisa ser contínua)
      const connected = new Set<string>([s]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const p of next) {
          for (const c of [...connected]) {
            if (Math.abs(timeToMinutes(p) - timeToMinutes(c)) === slotMinutes && !connected.has(p)) {
              connected.add(p);
              changed = true;
            }
          }
        }
      }
      if (connected.size === 1) return [s];
      return [...connected].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
    });
  }

  const sortedSelection = useMemo(
    () => [...selectedSlots].sort((a, b) => timeToMinutes(a) - timeToMinutes(b)),
    [selectedSlots]
  );
  const range =
    sortedSelection.length > 0
      ? {
          startTime: sortedSelection[0],
          endTime: minutesToTime(timeToMinutes(sortedSelection[sortedSelection.length - 1]) + slotMinutes),
        }
      : null;
  const hours = sortedSelection.length * (slotMinutes / 60);
  const totalPrice = court ? court.pricePerHour * hours : 0;

  const bookMutation = useMutation({
    mutationFn: () =>
      createReservation({
        courtId,
        date: effectiveDate,
        slots: sortedSelection,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (reservation) => {
      setConfirmed(reservation);
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      toast.success("Reserva confirmada!", {
        description: `${court?.name} · ${effectiveDate.split("-").reverse().join("/")} · ${range?.startTime}–${range?.endTime}`,
      });
    },
    onError: (err: Error) => {
      toast.error("Não foi possível reservar", { description: err.message });
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
    },
  });

  if (!court) {
    return (
      <div className="glass rounded-[26px] p-10 text-center text-sm text-muted-foreground">
        Quadra não encontrada.
      </div>
    );
  }

  const canSubmit = !!user && sortedSelection.length > 0 && !bookMutation.isPending;

  return (
    <div className="flex flex-col gap-6 pb-40 md:pb-24">
      {/* Hero */}
      <section className="rise-in relative overflow-hidden rounded-[26px]">
        <div className="relative h-44 sm:h-52">
          <CourtVisual surface={court.surface} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/10" />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Voltar"
            onClick={() => selectCourt(null)}
            className="absolute top-3.5 left-3.5 size-10 rounded-full bg-white/25 text-white backdrop-blur-xl border border-white/30 hover:bg-white/40"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex items-center gap-2 mb-1.5">
              <SurfaceBadge surface={court.surface} />
              <span className="pill bg-black/30 text-white/90 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
                {formatBRL(court.pricePerHour)}/h
              </span>
            </div>
            <h1 className="text-white onui-title text-2xl drop-shadow-md">{court.name}</h1>
          </div>
        </div>
      </section>

      {/* Info da quadra */}
      {(court.address || court.bookingMode === "INDIVIDUAL") && (
        <section className="flex flex-wrap gap-2">
          {court.address && (
            <span className="glass-chip pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-foreground/80">
              <MapPin className="size-3.5 text-primary" />
              {court.address}
            </span>
          )}
          <span className="glass-chip pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-foreground/80">
            <BadgeCheck className="size-3.5 text-primary" />
            {court.bookingMode === "INDIVIDUAL" ? "Reserva individual" : "Modo partida"}
            {` · blocos de ${slotMinutes} min`}
          </span>
        </section>
      )}

      {/* Data */}
      <section aria-label="Data da reserva">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5 px-0.5 flex items-center gap-1.5">
          <CalendarDays className="size-3.5" /> Data
        </h2>
        <DateStrip value={effectiveDate} onChange={(d) => { setBookingDate(d); setSelectedSlots([]); }} />
      </section>

      {/* Slots */}
      <section aria-label="Horários disponíveis">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5 px-0.5 flex items-center gap-1.5">
          <Clock className="size-3.5" /> Horários
          <span className="ml-auto normal-case font-medium text-[11px] text-muted-foreground/80">
            toque para combinar horários seguidos
          </span>
        </h2>

        {wholeDayBlocked ? (
          <div className="glass rounded-[22px] p-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
            <Lock className="size-5" />
            Agenda bloqueada neste dia
            {blockReason(effectiveDate, agenda?.blockedSlots ?? []) && (
              <span className="text-xs">{blockReason(effectiveDate, agenda?.blockedSlots ?? [])}</span>
            )}
          </div>
        ) : loadingSlots ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[4.25rem] rounded-[1.15rem] bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="glass rounded-[22px] p-8 text-center text-sm text-muted-foreground">
            Sem horários publicados para este dia da semana.
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {slots.map((s) => {
              const state = slotState(s);
              const selected = selectedSlots.includes(s);
              const reason = blockByStart.get(s);
              return (
                <button
                  key={s}
                  disabled={state !== "available"}
                  aria-label={`${s} ${state === "booked" ? "— ocupado" : state === "blocked" ? `— bloqueado${reason ? `: ${reason}` : ""}` : state === "past" ? "— passado" : "— disponível"}`}
                  title={state === "blocked" && reason ? reason : undefined}
                  onClick={() => toggleSlot(s)}
                  className={cn(
                    "h-[4.25rem] rounded-[1.15rem] flex flex-col items-center justify-center gap-0.5 border transition-all duration-200 text-sm",
                    state === "past" &&
                      "bg-muted/40 dark:bg-muted/20 border-transparent text-muted-foreground/40 cursor-not-allowed",
                    state === "booked" &&
                      "bg-destructive/8 dark:bg-destructive/10 border-destructive/15 text-destructive/70 cursor-not-allowed",
                    state === "blocked" &&
                      "bg-muted/60 dark:bg-muted/30 border-dashed border-muted-foreground/30 text-muted-foreground/70 cursor-not-allowed",
                    state === "available" &&
                      !selected &&
                      "glass-chip text-foreground font-semibold active:scale-95 hover:border-primary/40",
                    selected &&
                      "slot-pop bg-primary border-primary text-primary-foreground font-bold shadow-lg shadow-primary/30"
                  )}
                >
                  <span className={cn("font-bold tabular-nums", selected && "text-base")}>{s}</span>
                  <span className="text-[10px] font-medium">
                    {state === "past"
                      ? "encerrado"
                      : state === "booked"
                        ? "ocupado"
                        : state === "blocked"
                          ? "bloqueado"
                          : selected
                            ? "selecionado"
                            : "livre"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3.5 flex items-start gap-2 text-[12px] text-muted-foreground px-0.5">
          <Info className="size-3.5 mt-0.5 shrink-0" />
          <p>
            Cada bloco dura {slotMinutes} minutos. Selecione blocos consecutivos para sessões mais longas —
            ex.: 08:30 + 10:00 para 3 horas.
          </p>
        </div>
      </section>

      {/* Sticky selection summary */}
      <AnimatePresence>
        {range && !confirmed && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="fixed inset-x-0 bottom-[4.9rem] md:bottom-5 z-40 px-4 pt-3"
          >
            <div className="mx-auto max-w-2xl">
              <div className="glass-strong rounded-[24px] p-3.5 flex items-center gap-3.5">
                <div className="grid size-12 shrink-0 place-items-center rounded-[16px] bg-primary/12 border border-primary/15">
                  <Clock className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground tabular-nums leading-tight">
                    {range.startTime} – {range.endTime}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {hours}h · {formatBRL(totalPrice)} · {court.name}
                  </p>
                </div>
                <Button
                  size="lg"
                  className="pill h-12 px-7 font-semibold shadow-lg shadow-primary/30"
                  onClick={() => setDrawerOpen(true)}
                >
                  Continuar
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation drawer */}
      <Drawer open={drawerOpen} onOpenChange={(open) => { setDrawerOpen(open); if (!open) bookMutation.reset(); }}>
        <DrawerContent className="rounded-t-[28px] px-5 pb-8 pt-3 max-h-[88vh]">
          <AnimatePresence mode="wait">
            {confirmed ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center text-center py-6 gap-4"
              >
                <div className="relative grid size-24 place-items-center rounded-full bg-primary/10">
                  <TennisBall className="size-14 absolute opacity-20" />
                  <svg viewBox="0 0 52 52" className="size-16">
                    <circle cx="26" cy="26" r="24" fill="none" stroke="var(--primary)" strokeWidth="3" opacity="0.25" />
                    <path
                      className="draw-check"
                      d="M15 27 L23 35 L38 18"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="onui-title text-2xl text-foreground">Reserva confirmada!</h3>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    {confirmed.court?.name ?? court.name} · {confirmed.date.split("-").reverse().join("/")}
                    <br />
                    <strong className="text-foreground">
                      {confirmed.startTime} – {confirmed.endTime}
                    </strong>{" "}
                    · {formatBRL(confirmed.totalPrice)}
                  </p>
                </div>
                <div className="glass-chip pill px-4 py-2 text-xs font-medium text-muted-foreground">
                  Reservado para {confirmed.customerName}
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-sm mt-2">
                  <Button
                    variant="secondary"
                    className="pill h-12 flex-1 font-semibold"
                    onClick={() => {
                      setDrawerOpen(false);
                      selectCourt(null);
                      setSelectedSlots([]);
                      setConfirmed(null);
                      setUserView("bookings");
                    }}
                  >
                    Ver minhas reservas
                  </Button>
                  <Button
                    className="pill h-12 flex-1 font-semibold"
                    onClick={() => {
                      setDrawerOpen(false);
                      setSelectedSlots([]);
                      setConfirmed(null);
                    }}
                  >
                    Nova reserva
                  </Button>
                </div>
              </motion.div>
            ) : !user ? (
              <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <DrawerHeader className="px-0 pt-1 text-left">
                  <DrawerTitle className="onui-title text-xl">Entre para reservar</DrawerTitle>
                  <DrawerDescription>
                    As reservas são vinculadas à sua conta do clube.
                  </DrawerDescription>
                </DrawerHeader>
                <div className="glass rounded-[20px] p-4 flex items-center gap-3.5">
                  <div className="w-24 h-16 rounded-[14px] overflow-hidden shrink-0">
                    <CourtVisual surface={court.surface} className="h-full w-full" showNet={false} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-foreground leading-tight">{court.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {effectiveDate.split("-").reverse().join("/")} ·{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {range?.startTime} – {range?.endTime}
                      </span>
                    </p>
                    <p className="text-xs font-bold text-primary mt-1">{formatBRL(totalPrice)}</p>
                  </div>
                </div>
                <AuthForm
                  onSuccess={() => {
                    // Usuário autenticado: o drawer troca para o formulário de confirmação
                  }}
                />
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <DrawerHeader className="px-0 pt-1 text-left">
                  <DrawerTitle className="onui-title text-xl">Confirmar reserva</DrawerTitle>
                  <DrawerDescription>
                    Revise os dados antes de finalizar.
                  </DrawerDescription>
                </DrawerHeader>

                {/* Summary card */}
                <div className="glass rounded-[20px] p-4 flex items-center gap-3.5">
                  <div className="w-24 h-16 rounded-[14px] overflow-hidden shrink-0">
                    <CourtVisual surface={court.surface} className="h-full w-full" showNet={false} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-foreground leading-tight">{court.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {effectiveDate.split("-").reverse().join("/")} ·{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {range?.startTime} – {range?.endTime}
                      </span>
                    </p>
                    <p className="text-xs font-bold text-primary mt-1">
                      {hours}h × {formatBRL(court.pricePerHour)} = {formatBRL(totalPrice)}
                    </p>
                  </div>
                </div>

                {/* Reservista */}
                <div className="glass-chip rounded-[16px] px-4 py-3 flex items-center gap-3">
                  <div className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary onui-title text-xs">
                    {user.name.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-foreground leading-tight truncate">{user.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {user.email ?? user.username}
                    </p>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="bk-notes" className="text-[13px] font-semibold">Observações (opcional)</Label>
                  <Textarea
                    id="bk-notes"
                    placeholder="Ex.: preciso de raquete emprestada"
                    className="min-h-[64px] rounded-[16px] bg-white/50 dark:bg-white/5 border-border resize-none"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button
                  size="lg"
                  disabled={!canSubmit}
                  className="pill h-[52px] font-semibold text-base shadow-lg shadow-primary/30 mt-1"
                  onClick={() => bookMutation.mutate()}
                >
                  {bookMutation.isPending ? (
                    <>
                      <Loader2 className="size-5 animate-spin" /> Confirmando…
                    </>
                  ) : (
                    <>
                      <Check className="size-5" /> Confirmar reserva · {formatBRL(totalPrice)}
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function blockReason(_date: string, blocks: { startTime: string | null; reason: string | null }[]): string | null {
  const wholeDay = blocks.find((b) => b.startTime === null);
  return wholeDay?.reason ?? null;
}
