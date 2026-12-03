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
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateStrip } from "@/components/tennis/shared";
import { CourtVisual, SurfaceBadge, TennisBall } from "@/components/tennis/visuals";
import { createReservation, fetchCourts, fetchReservations, qk } from "@/lib/api";
import {
  formatDateKey,
  formatBRL,
  generateSlots,
  isSlotPast,
  minutesToTime,
  timeToMinutes,
} from "@/lib/slots";
import { useAppStore } from "@/lib/store";
import type { Reservation } from "@/lib/types";
import { cn } from "@/lib/utils";

type SlotState = "available" | "booked" | "past";

export function BookingView({ courtId }: { courtId: string }) {
  const queryClient = useQueryClient();
  const selectCourt = useAppStore((s) => s.selectCourt);
  const bookingDate = useAppStore((s) => s.bookingDate);
  const setBookingDate = useAppStore((s) => s.setBookingDate);
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const setUserView = useAppStore((s) => s.setUserView);

  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    phone: profile?.phone ?? "",
    notes: "",
  });
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  const effectiveDate = bookingDate || formatDateKey(new Date());

  const { data: courts } = useQuery({ queryKey: qk.courts, queryFn: fetchCourts });
  const court = courts?.find((c) => c.id === courtId);

  const { data: settings } = useQuery({
    queryKey: qk.settings,
    queryFn: async () => (await fetch("/api/settings")).json() as Promise<{ clubName: string; openTime: string; closeTime: string; slotMinutes: number }>,
  });

  const { data: reservations, isLoading: loadingSlots } = useQuery({
    queryKey: qk.reservations({ courtId, date: effectiveDate }),
    queryFn: () => fetchReservations({ courtId, date: effectiveDate }),
  });

  const slotMinutes = settings?.slotMinutes ?? 60;
  const slots = useMemo(
    () => generateSlots(settings?.openTime ?? "06:00", settings?.closeTime ?? "23:00", slotMinutes),
    [settings, slotMinutes]
  );

  function isSlotBookedOrInside(s: string): boolean {
    const sStart = timeToMinutes(s);
    const sEnd = sStart + slotMinutes;
    return (reservations ?? []).some(
      (r) => timeToMinutes(r.startTime) < sEnd && timeToMinutes(r.endTime) > sStart
    );
  }

  function toggleSlot(s: string) {
    setSelectedSlots((prev) => {
      if (prev.includes(s)) return prev.filter((x) => x !== s);
      const next = [...prev, s];
      // enforce consecutive selection: keep only slots connected to the new one
      const connected = new Set<string>([s]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const p of next) {
          for (const c of [...connected]) {
            const d = Math.abs(timeToMinutes(p) - timeToMinutes(c));
            if (d === slotMinutes && !connected.has(p)) {
              connected.add(p);
              changed = true;
            }
          }
        }
      }
      // if adding an isolated slot, start fresh selection from it
      if (connected.size === 1) return [s];
      const sorted = [...connected].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
      return sorted;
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
        customerName: form.name.trim(),
        customerEmail: form.email.trim(),
        customerPhone: form.phone.trim() || undefined,
        notes: form.notes.trim() || undefined,
      }),
    onSuccess: (reservation) => {
      setConfirmed(reservation);
      if (!profile && form.name.trim() && form.email.trim()) {
        setProfile({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
      }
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

  const canSubmit =
    form.name.trim().length >= 2 &&
    /\S+@\S+\.\S+/.test(form.email) &&
    sortedSelection.length > 0 &&
    !bookMutation.isPending;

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

      {/* Court features */}
      {court.features.length > 0 && (
        <section className="flex flex-wrap gap-2">
          {court.features.map((f) => (
            <span
              key={f}
              className="glass-chip pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-foreground/80"
            >
              <BadgeCheck className="size-3.5 text-primary" />
              {f}
            </span>
          ))}
        </section>
      )}

      {/* Date */}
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

        {loadingSlots ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-[4.25rem] rounded-[1.15rem] bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {slots.map((s) => {
              const state: SlotState = isSlotPast(effectiveDate, s)
                ? "past"
                : isSlotBookedOrInside(s)
                  ? "booked"
                  : "available";
              const selected = selectedSlots.includes(s);
              return (
                <button
                  key={s}
                  disabled={state !== "available"}
                  aria-label={`${s} ${state === "booked" ? "— ocupado" : state === "past" ? "— passado" : "— disponível"}`}
                  onClick={() => toggleSlot(s)}
                  className={cn(
                    "h-[4.25rem] rounded-[1.15rem] flex flex-col items-center justify-center gap-0.5 border transition-all duration-200 text-sm",
                    state === "past" &&
                      "bg-muted/40 dark:bg-muted/20 border-transparent text-muted-foreground/40 cursor-not-allowed",
                    state === "booked" &&
                      "bg-destructive/8 dark:bg-destructive/10 border-destructive/15 text-destructive/70 cursor-not-allowed",
                    state === "available" &&
                      !selected &&
                      "glass-chip text-foreground font-semibold active:scale-95 hover:border-primary/40",
                    selected &&
                      "slot-pop bg-primary border-primary text-primary-foreground font-bold shadow-lg shadow-primary/30"
                  )}
                >
                  <span className={cn("font-bold tabular-nums", selected && "text-base")}>{s}</span>
                  <span className="text-[10px] font-medium">
                    {state === "past" ? "encerrado" : state === "booked" ? "ocupado" : selected ? "selecionado" : "livre"}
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
            ex.: 09:00 + 10:00 para 2 horas.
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
                  Enviado para {confirmed.customerEmail}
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

                {/* Form */}
                <div className="grid gap-3.5">
                  <div className="grid gap-1.5">
                    <Label htmlFor="bk-name" className="text-[13px] font-semibold">Nome completo *</Label>
                    <Input
                      id="bk-name"
                      autoComplete="name"
                      placeholder="Como devemos te chamar?"
                      className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 border-border"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="bk-email" className="text-[13px] font-semibold">E-mail *</Label>
                    <Input
                      id="bk-email"
                      type="email"
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                      className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 border-border"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="bk-phone" className="text-[13px] font-semibold">WhatsApp (opcional)</Label>
                    <Input
                      id="bk-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="(11) 90000-0000"
                      className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 border-border"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="bk-notes" className="text-[13px] font-semibold">Observações (opcional)</Label>
                    <Textarea
                      id="bk-notes"
                      placeholder="Ex.: preciso de raquete emprestada"
                      className="min-h-[64px] rounded-[16px] bg-white/50 dark:bg-white/5 border-border resize-none"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>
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
