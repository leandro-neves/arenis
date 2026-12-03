"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CalendarX2, ChevronRight, Clock3, Mail, Wallet, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CardSkeletons, EmptyState } from "@/components/tennis/shared";
import { CourtVisual, SurfaceBadge } from "@/components/tennis/visuals";
import { fetchReservations, qk, updateReservationStatus } from "@/lib/api";
import { formatBRL, formatLongDate, isSlotPast } from "@/lib/slots";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function StatusPill({ status }: { status: string }) {
  const cancelled = status === "cancelled";
  return (
    <span
      className={cn(
        "pill inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold",
        cancelled
          ? "bg-destructive/12 text-destructive border border-destructive/20"
          : "bg-primary/12 text-primary border border-primary/20"
      )}
    >
      <span className={cn("size-1.5 rounded-full", cancelled ? "bg-destructive" : "bg-primary")} />
      {cancelled ? "Cancelada" : "Confirmada"}
    </span>
  );
}

export function BookingsView() {
  const queryClient = useQueryClient();
  const profile = useAppStore((s) => s.profile);
  const setUserView = useAppStore((s) => s.setUserView);
  const setMode = useAppStore((s) => s.setMode);

  const { data: reservations, isLoading } = useQuery({
    queryKey: qk.reservations({ email: profile?.email }),
    queryFn: () => fetchReservations({ email: profile?.email, status: "all" }),
    enabled: !!profile?.email,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => updateReservationStatus(id, "cancelled"),
    onSuccess: () => {
      toast.success("Reserva cancelada", { description: "O horário voltou a ficar disponível." });
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
    },
    onError: (err: Error) => toast.error("Erro ao cancelar", { description: err.message }),
  });

  if (!profile?.email) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="onui-title text-2xl text-foreground">Minhas reservas</h1>
        <EmptyState
          icon={<Mail className="size-7" />}
          title="Informe seu e-mail"
          description="Preencha seu perfil com nome e e-mail para ver e gerenciar suas reservas."
          action={
            <Button className="pill mt-1 font-semibold" onClick={() => setUserView("profile")}>
              Ir para o perfil <ChevronRight className="size-4" />
            </Button>
          }
        />
      </div>
    );
  }

  const upcoming = (reservations ?? []).filter((r) => r.status === "confirmed" && !isSlotPast(r.date, r.startTime));
  const past = (reservations ?? []).filter((r) => r.status !== "confirmed" || isSlotPast(r.date, r.startTime));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Minhas reservas</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Gerencie suas sessões de jogo</p>
      </div>

      {isLoading ? (
        <CardSkeletons count={2} height="h-28" />
      ) : upcoming.length === 0 && past.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="size-7" />}
          title="Nenhuma reserva ainda"
          description="Que tal garantir um horário? Escolha uma quadra e jogue ainda esta semana."
          action={
            <Button className="pill mt-1 font-semibold" onClick={() => setUserView("home")}>
              Reservar quadra <ChevronRight className="size-4" />
            </Button>
          }
        />
      ) : (
        <>
          {upcoming.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground px-0.5">
                Próximas
              </h2>
              {upcoming.map((r, i) => (
                <motion.article
                  key={r.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass inner-highlight rounded-[24px] p-4 flex items-center gap-4"
                >
                  <div className="w-20 h-[4.25rem] rounded-[16px] overflow-hidden shrink-0">
                    <CourtVisual surface={r.court?.surface ?? "hard"} className="h-full w-full" showNet={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-foreground leading-tight truncate">{r.court?.name}</p>
                      <StatusPill status={r.status} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatLongDate(r.date)} ·{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {r.startTime}–{r.endTime}
                      </span>
                    </p>
                    <p className="text-xs font-bold text-primary mt-0.5">{formatBRL(r.totalPrice)}</p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Cancelar reserva de ${r.court?.name}`}
                        className="size-10 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <XCircle className="size-5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-[24px] max-w-sm">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="onui-title">Cancelar reserva?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {r.court?.name} · {formatLongDate(r.date)} às {r.startTime}. O horário será liberado
                          para outros jogadores.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="flex-row gap-2.5 sm:justify-center pt-1">
                        <AlertDialogCancel className="pill mt-0 font-semibold">Manter</AlertDialogCancel>
                        <AlertDialogAction
                          className="pill font-semibold bg-destructive text-white hover:bg-destructive/90"
                          onClick={() => cancelMutation.mutate(r.id)}
                        >
                          Cancelar reserva
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </motion.article>
              ))}
            </section>
          )}

          {past.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground px-0.5">
                Histórico
              </h2>
              {past.map((r) => (
                <article
                  key={r.id}
                  className="glass rounded-[24px] p-4 flex items-center gap-4 opacity-70"
                >
                  <div className="w-20 h-[4.25rem] rounded-[16px] overflow-hidden shrink-0 grayscale-[0.4]">
                    <CourtVisual surface={r.court?.surface ?? "hard"} className="h-full w-full" showNet={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-foreground leading-tight truncate">{r.court?.name}</p>
                      <StatusPill status={r.status} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatLongDate(r.date)} · {r.startTime}–{r.endTime}
                    </p>
                    <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                      {formatBRL(r.totalPrice)}
                    </p>
                  </div>
                  {r.status === "confirmed" && (
                    <span className="pill glass-chip px-2.5 py-1 text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                      <Clock3 className="size-3" /> concluída
                    </span>
                  )}
                </article>
              ))}
            </section>
          )}

          <section className="glass rounded-[24px] p-5 flex items-center gap-4">
            <div className="grid size-12 place-items-center rounded-[16px] bg-primary/12 border border-primary/15">
              <Wallet className="size-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-foreground">Total investido no jogo</p>
              <p className="text-xs text-muted-foreground">
                {(reservations ?? []).filter((r) => r.status === "confirmed").length} sessões reservadas
              </p>
            </div>
            <p className="onui-title text-xl text-primary">
              {formatBRL(
                (reservations ?? [])
                  .filter((r) => r.status === "confirmed")
                  .reduce((sum, r) => sum + r.totalPrice, 0)
              )}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
