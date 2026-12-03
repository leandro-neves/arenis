"use client";

import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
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
import { SURFACE_LABELS } from "@/lib/types";
import { CourtVisual } from "@/components/tennis/visuals";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface CourtForm {
  name: string;
  surface: string;
  pricePerHour: string;
  description: string;
  features: string;
  active: boolean;
}

const EMPTY_FORM: CourtForm = {
  name: "",
  surface: "clay",
  pricePerHour: "80",
  description: "",
  features: "Iluminação LED, Vestíario",
  active: true,
};

export function AdminCourts({ pin }: { pin: string }) {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CourtForm>(EMPTY_FORM);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const { data: courts, isLoading } = useQuery({
    queryKey: qk.adminCourts,
    queryFn: () => fetchAdminCourts(pin),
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
      surface: court.surface,
      pricePerHour: String(court.pricePerHour),
      description: court.description ?? "",
      features: court.features.join(", "),
      active: court.active,
    });
    setDrawerOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        surface: form.surface,
        pricePerHour: Number(form.pricePerHour),
        description: form.description.trim() || undefined,
        features: form.features
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean),
        active: form.active,
      };
      if (editingId) return updateCourt(pin, editingId, payload);
      return createCourt(pin, payload);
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
    mutationFn: ({ id, active }: { id: string; active: boolean }) => updateCourt(pin, id, { active }),
    onMutate: async ({ id, active }) => {
      // optimistic update
      queryClient.setQueryData<CourtWithFlag[]>(qk.adminCourts, (old) =>
        (old ?? []).map((c) => (c.id === id ? { ...c, active } : c))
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
    mutationFn: (id: string) => deleteCourt(pin, id),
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
            {courts?.filter((c) => c.active).length ?? "—"} ativas de {courts?.length ?? "—"}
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
                !court.active && "opacity-70"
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
                    court.active ? "bg-tennis/85 text-tennis-foreground" : "bg-black/45 text-white/90"
                  )}
                >
                  {court.active ? "ativa" : "inativa"}
                </span>
              </div>
              <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1">
                <p className="text-[13px] text-muted-foreground leading-snug line-clamp-2">
                  {court.description || `${SURFACE_LABELS[court.surface]}`}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {court.features.slice(0, 3).map((f) => (
                    <span key={f} className="glass-chip pill px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {f}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground font-medium">por hora</p>
                    <p className="onui-title text-lg text-foreground">{formatBRL(court.pricePerHour)}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={court.active}
                      onCheckedChange={(v) => toggleMutation.mutate({ id: court.id, active: v })}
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
                placeholder="Ex.: Quadra 5 — Saibro"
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
                    {Object.entries(SURFACE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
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

            <div className="grid gap-1.5">
              <Label htmlFor="ct-desc" className="text-[13px] font-semibold">Descrição</Label>
              <Textarea
                id="ct-desc"
                placeholder="Detalhes que ajudem o jogador a escolher…"
                className="min-h-[70px] rounded-[16px] bg-white/50 dark:bg-white/5 resize-none"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="ct-features" className="text-[13px] font-semibold">
                Comodidades (separadas por vírgula)
              </Label>
              <Input
                id="ct-features"
                placeholder="Iluminação LED, Vestiário, Estacionamento"
                className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
                value={form.features}
                onChange={(e) => setForm({ ...form, features: e.target.value })}
              />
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
                checked={form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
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
              Todas as reservas vinculadas a esta quadra também serão excluídas. Esta ação não pode ser
              desfeita.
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

// local helper type (admin courts include inactive)
type CourtWithFlag = {
  id: string;
  name: string;
  surface: string;
  pricePerHour: number;
  description: string | null;
  features: string[];
  active: boolean;
};
