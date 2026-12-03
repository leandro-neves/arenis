"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CalendarDays, CheckCheck, Loader2, Search, Trash2, XCircle } from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchAdminCourts, fetchReservations, qk, deleteReservation, updateReservationStatus } from "@/lib/api";
import { formatBRL, formatDateKey, formatLongDate } from "@/lib/slots";
import { useAppStore } from "@/lib/store";
import { SurfaceBadge } from "@/components/tennis/visuals";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "confirmed" | "cancelled";

export function AdminReservations({ pin }: { pin: string }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [courtFilter, setCourtFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [toDelete, setToDelete] = useState<string | null>(null);

  const { data: courts } = useQuery({
    queryKey: qk.adminCourts,
    queryFn: () => fetchAdminCourts(pin),
  });

  const { data: reservations, isLoading } = useQuery({
    // fetch a broad window: last 14 days + next 14 days via per-court date-independent fetch
    queryKey: ["admin-reservations", pin],
    queryFn: async () => {
      // The API filters by single date/email; for admin we fetch a window of dates
      const dates: string[] = [];
      for (let i = -14; i <= 14; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        dates.push(formatDateKey(d));
      }
      const results = await Promise.all(
        dates.map((date) => fetchReservations({ date, status: "all" }))
      );
      const flat = results.flat();
      const unique = new Map(flat.map((r) => [r.id, r]));
      return [...unique.values()].sort((a, b) =>
        a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => updateReservationStatus(id, "cancelled", pin),
    onSuccess: () => {
      toast.success("Reserva cancelada");
      queryClient.invalidateQueries({ queryKey: ["admin-reservations"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (err: Error) => toast.error("Erro", { description: err.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReservation(id, pin),
    onSuccess: () => {
      toast.success("Reserva excluída");
      queryClient.invalidateQueries({ queryKey: ["admin-reservations"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setToDelete(null);
    },
    onError: (err: Error) => toast.error("Erro", { description: err.message }),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (reservations ?? []).filter((r) => {
      if (statusFilter === "confirmed" && r.status !== "confirmed") return false;
      if (statusFilter === "cancelled" && r.status !== "cancelled") return false;
      if (courtFilter !== "all" && r.courtId !== courtFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (q) {
        const hay = `${r.customerName} ${r.customerEmail} ${r.court?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reservations, statusFilter, courtFilter, dateFilter, search]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Reservas</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {filtered.length} no período · últimas 2 semanas e próximas 2
        </p>
      </div>

      {/* Filters */}
      <section className="glass rounded-[22px] p-3.5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por cliente, e-mail ou quadra…"
            className="pl-10 h-11 rounded-[16px] bg-white/50 dark:bg-white/5"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="h-11 rounded-[16px] w-full sm:w-40 bg-white/50 dark:bg-white/5 font-semibold">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[18px]">
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="confirmed">Confirmadas</SelectItem>
            <SelectItem value="cancelled">Canceladas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={courtFilter} onValueChange={setCourtFilter}>
          <SelectTrigger className="h-11 rounded-[16px] w-full sm:w-44 bg-white/50 dark:bg-white/5 font-semibold">
            <SelectValue placeholder="Quadra" />
          </SelectTrigger>
          <SelectContent className="rounded-[18px]">
            <SelectItem value="all">Todas as quadras</SelectItem>
            {(courts ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative">
          <CalendarDays className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            type="date"
            aria-label="Filtrar por data"
            className="pl-10 h-11 rounded-[16px] w-full sm:w-40 bg-white/50 dark:bg-white/5"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
        {dateFilter && (
          <Button
            variant="ghost"
            className="pill h-11 font-semibold text-muted-foreground"
            onClick={() => setDateFilter("")}
          >
            Limpar data
          </Button>
        )}
      </section>

      {/* List */}
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass rounded-[22px] h-20 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-[26px] p-10 text-center text-sm text-muted-foreground">
          Nenhuma reserva encontrada com esses filtros.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              className={cn(
                "glass rounded-[22px] p-4 flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4",
                r.status === "cancelled" && "opacity-60"
              )}
            >
              {/* When */}
              <div className="flex lg:flex-col items-center gap-2 lg:gap-0.5 lg:w-24 shrink-0">
                <p className="onui-title text-base text-foreground tabular-nums">
                  {r.startTime}–{r.endTime}
                </p>
                <p className="text-[11px] text-muted-foreground">{formatLongDate(r.date)}</p>
              </div>

              {/* Customer */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-foreground text-[15px] leading-tight">{r.customerName}</p>
                  {r.court && <SurfaceBadge surface={r.court.surface} className="scale-90" />}
                  <span
                    className={cn(
                      "pill px-2 py-0.5 text-[10px] font-bold",
                      r.status === "cancelled"
                        ? "bg-destructive/12 text-destructive"
                        : "bg-primary/12 text-primary"
                    )}
                  >
                    {r.status === "cancelled" ? "cancelada" : "confirmada"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {r.court?.name} · {r.customerEmail}
                  {r.customerPhone ? ` · ${r.customerPhone}` : ""}
                </p>
              </div>

              {/* Price + actions */}
              <div className="flex items-center gap-2.5 lg:gap-3">
                <p className="font-extrabold text-foreground tabular-nums lg:w-20 text-right">
                  {formatBRL(r.totalPrice)}
                </p>
                {r.status === "confirmed" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Cancelar reserva de ${r.customerName}`}
                    className="size-10 rounded-full text-destructive hover:bg-destructive/10"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(r.id)}
                  >
                    <XCircle className="size-5" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir reserva de ${r.customerName}`}
                  className="size-10 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setToDelete(r.id)}
                >
                  <Trash2 className="size-5" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent className="rounded-[24px] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="onui-title">Excluir reserva?</AlertDialogTitle>
            <AlertDialogDescription>
              A reserva será removida permanentemente do histórico. Prefira cancelar para manter o registro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2.5 sm:justify-center">
            <AlertDialogCancel className="pill mt-0 font-semibold">Voltar</AlertDialogCancel>
            <AlertDialogAction
              className="pill font-semibold bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => toDelete && deleteMutation.mutate(toDelete)}
            >
              {deleteMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
