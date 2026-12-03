"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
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
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createCourt, deleteCourt, fetchAdminCourts, qk, updateCourt } from "@/lib/api";
import { formatBRL } from "@/lib/slots";
import { CourtVisual } from "@/components/tennis/visuals";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Court } from "@/lib/types";

const SURFACE_OPTIONS: { value: string; label: string }[] = [
  { value: "CLAY", label: "Saibro" },
  { value: "HARD", label: "Rápida" },
  { value: "GRASS", label: "Grama" },
  { value: "INDOOR", label: "Coberta" },
];
const TYPE_OPTIONS = [
  { value: "OUTDOOR", label: "Descoberta" },
  { value: "INDOOR", label: "Coberta (ginásio)" },
];
const MODE_OPTIONS = [
  { value: "MATCH", label: "Partida" },
  { value: "INDIVIDUAL", label: "Individual" },
];
const SURFACE_LABELS: Record<string, string> = {
  CLAY: "Saibro",
  HARD: "Rápida",
  GRASS: "Grama",
  INDOOR: "Coberta",
};

interface CourtForm {
  name: string;
  type: string;
  surface: string;
  pricePerHour: string;
  bookingMode: string;
  slotDurationMinutes: string; // "" = padrão do sistema (90 min)
  address: string;
  isActive: boolean;
}

const EMPTY_FORM: CourtForm = {
  name: "",
  type: "OUTDOOR",
  surface: "CLAY",
  pricePerHour: "60",
  bookingMode: "MATCH",
  slotDurationMinutes: "",
  address: "",
  isActive: true,
};

export function AdminCourts() {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CourtForm>(EMPTY_FORM);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const { data: courts, isLoading } = useQuery({
    queryKey: qk.adminCourts,
    queryFn: fetchAdminCourts,
  });

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  }

  function openEdit(id: string) {
    const court = courts?.find((c) => c.id === id);
    if (!court) return;
    setEditingId(id);
    setForm({
      name: court.name,
      type: court.type,
      surface: court.surface,
      pricePerHour: String(court.pricePerHour),
      bookingMode: court.bookingMode,
      slotDurationMinutes: court.slotDurationMinutes != null ? String(court.slotDurationMinutes) : "",
      address: court.address ?? "",
      isActive: court.isActive,
    });
    setDrawerOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        surface: form.surface.toUpperCase(),
        pricePerHour: Number(form.pricePerHour),
        bookingMode: form.bookingMode,
        slotDurationMinutes: form.slotDurationMinutes ? Number(form.slotDurationMinutes) : null,
        address: form.address.trim() || undefined,
        isActive: form.isActive,
        // timeSlots não é editado aqui — agenda por dia da semana é gerida no painel do sistema original
      };
      if (editingId) return updateCourt(editingId, payload);
      return createCourt(payload);
    },
    onSuccess: () => {
      toast.success(editingId ? "Quadra atualizada" : "Quadra criada", {
        description: form.name.trim(),
      });
      setDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ["courts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (err: Error) => toast.error("Erro ao salvar", { description: err.message }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateCourt(id, { isActive }),
    onMutate: async ({ id, isActive }) => {
      // optimistic update
      queryClient.setQueryData<Court[]>(qk.adminCourts, (old) =>
        (old ?? []).map((c) => (c.id === id ? { ...c, isActive } : c))
      );
    },
    onError: (err: Error) => {
      toast.error("Erro", { description: err.message });
      queryClient.invalidateQueries({ queryKey: ["courts"] });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCourt(id),
    onSuccess: () => {
      toast.success("Quadra excluída");
      setToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["courts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin-reservations"] });
    },
    onError: (err: Error) => toast.error("Erro", { description: err.message }),
  });

  const canSave = form.name.trim().length >= 2 && Number(form.pricePerHour) > 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="onui-title text-2xl text-foreground">Quadras</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {courts?.filter((c) => c.isActive).length ?? "—"} ativas de {courts?.length ?? "—"}
          </p>
        </div>
        <Button className="pill h-11 px-5 font-semibold shadow-lg shadow-primary/25" onClick={openCreate}>
          <Plus className="size-4" /> Nova quadra
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass rounded-[26px] h-64 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(courts ?? []).map((court, i) => (
            <motion.article
              key={court.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.05, 0.25) }}
              className={cn(
                "glass inner-highlight rounded-[26px] overflow-hidden flex flex-col",
                !court.isActive && "opacity-70"
              )}
            >
              <div className="relative h-32">
                <CourtVisual surface={court.surface} className="absolute inset-0 h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                <h3 className="absolute bottom-2.5 left-4 text-white font-bold text-base drop-shadow-md">
                  {court.name}
                </h3>
                <span
                  className={cn(
                    "absolute top-3 right-3 pill px-2.5 py-1 text-[10px] font-bold backdrop-blur-md",
                    court.isActive ? "bg-tennis/85 text-tennis-foreground" : "bg-black/45 text-white/90"
                  )}
                >
                  {court.isActive ? "ativa" : "inativa"}
                </span>
              </div>
              <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1">
                <p className="text-[13px] text-muted-foreground leading-snug line-clamp-2">
                  {court.address || `${SURFACE_LABELS[court.surface] ?? court.surface} · ${court.bookingMode === "INDIVIDUAL" ? "reserva individual" : "modo partida"}`}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="glass-chip pill px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    blocos de {court.slotDurationMinutes ?? 90} min
                  </span>
                  <span className="glass-chip pill px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {court.bookingMode === "INDIVIDUAL" ? "individual" : "partida"}
                  </span>
                  {court.timeSlots && (
                    <span className="glass-chip pill px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      agenda por dia da semana
                    </span>
                  )}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground font-medium">por hora</p>
                    <p className="onui-title text-lg text-foreground">{formatBRL(court.pricePerHour)}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={court.isActive}
                      onCheckedChange={(v) => toggleMutation.mutate({ id: court.id, isActive: v })}
                      aria-label={`Ativar ${court.name}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${court.name}`}
                      className="size-9 rounded-full"
                      onClick={() => openEdit(court.id)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Excluir ${court.name}`}
                      className="size-9 rounded-full text-destructive hover:bg-destructive/10"
                      onClick={() => setToDelete({ id: court.id, name: court.name })}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Create/Edit drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="rounded-t-[28px] px-5 pb-8 pt-3 max-h-[90vh]">
          <DrawerHeader className="px-0 pt-1 text-left">
            <DrawerTitle className="onui-title text-xl">
              {editingId ? "Editar quadra" : "Nova quadra"}
            </DrawerTitle>
            <DrawerDescription>
              {editingId ? "Atualize os dados da quadra." : "Cadastre uma quadra para reserva."}
            </DrawerDescription>
          </DrawerHeader>

          <div className="flex flex-col gap-4 overflow-y-auto nice-scroll px-0.5">
            <div className="grid gap-1.5">
              <Label htmlFor="ct-name" className="text-[13px] font-semibold">Nome *</Label>
              <Input
                id="ct-name"
                placeholder="Ex.: Top Spin (Quadra 3)"
                className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="grid gap-1.5">
                <Label className="text-[13px] font-semibold">Superfície</Label>
                <Select value={form.surface} onValueChange={(v) => setForm({ ...form, surface: v })}>
                  <SelectTrigger className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[18px]">
                    {SURFACE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ct-price" className="text-[13px] font-semibold">Preço/hora (R$) *</Label>
                <Input
                  id="ct-price"
                  type="number"
                  min={0}
                  step={5}
                  className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
                  value={form.pricePerHour}
                  onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="grid gap-1.5">
                <Label className="text-[13px] font-semibold">Tipo</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[18px]">
                    {TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-[13px] font-semibold">Modo de reserva</Label>
                <Select value={form.bookingMode} onValueChange={(v) => setForm({ ...form, bookingMode: v })}>
                  <SelectTrigger className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[18px]">
                    {MODE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="grid gap-1.5">
                <Label className="text-[13px] font-semibold">Duração do bloco</Label>
                <Select
                  value={form.slotDurationMinutes || "default"}
                  onValueChange={(v) => setForm({ ...form, slotDurationMinutes: v === "default" ? "" : v })}
                >
                  <SelectTrigger className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[18px]">
                    <SelectItem value="default">Padrão (90 min)</SelectItem>
                    <SelectItem value="60">60 minutos</SelectItem>
                    <SelectItem value="90">90 minutos</SelectItem>
                    <SelectItem value="120">2 horas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ct-address" className="text-[13px] font-semibold">Endereço</Label>
                <Input
                  id="ct-address"
                  placeholder="Onde fica a quadra"
                  className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
            </div>

            {/* Live preview */}
            <div className="glass-chip rounded-[18px] p-3 flex items-center gap-3">
              <div className="w-24 h-14 rounded-[12px] overflow-hidden shrink-0">
                <CourtVisual surface={form.surface} className="h-full w-full" showNet={false} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-foreground truncate">{form.name || "Nome da quadra"}</p>
                <p className="text-xs text-muted-foreground">
                  {SURFACE_LABELS[form.surface]} · {formatBRL(Number(form.pricePerHour) || 0)}/h
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between glass-chip rounded-[18px] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Quadra ativa</p>
                <p className="text-xs text-muted-foreground">Aparece no app para reservas</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                aria-label="Quadra ativa"
              />
            </div>
          </div>

          <DrawerFooter className="px-0">
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                className="pill h-12 flex-1 font-semibold"
                onClick={() => setDrawerOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="pill h-12 flex-1 font-semibold shadow-lg shadow-primary/25"
                disabled={!canSave || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {editingId ? "Salvar" : "Criar quadra"}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Delete confirm */}
      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent className="rounded-[24px] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="onui-title">Excluir “{toDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Se a quadra tiver reservas ou vínculos no histórico, a exclusão será bloqueada — nesse caso,
              prefira desativá-la para removê-la do app sem perder o histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2.5 sm:justify-center">
            <AlertDialogCancel className="pill mt-0 font-semibold">Manter quadra</AlertDialogCancel>
            <AlertDialogAction
              className="pill font-semibold bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => toDelete && deleteMutation.mutate(toDelete.id)}
            >
              {deleteMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Excluir quadra
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
