"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, KeyRound, Loader2, RotateCcw, Save, Store } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { fetchSettings, qk, saveSettings } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import type { Settings } from "@/lib/types";

/** Form initialized from fetched settings; remounts via key when data changes */
function SettingsForm({ pin, initial }: { pin: string; initial: Settings }) {
  const queryClient = useQueryClient();
  const setAdminPin = useAppStore((s) => s.setAdminPin);
  const [form, setForm] = useState({
    clubName: initial.clubName,
    openTime: initial.openTime,
    closeTime: initial.closeTime,
    slotMinutes: String(initial.slotMinutes),
  });
  const [newPin, setNewPin] = useState("");

  const saveMutation = useMutation({
    mutationFn: async (payload: Parameters<typeof saveSettings>[1]) => saveSettings(pin, payload),
    onSuccess: (_data, payload) => {
      toast.success("Ajustes salvos");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      if (payload.adminPin) {
        setAdminPin(payload.adminPin);
        setNewPin("");
        toast.success("PIN atualizado", { description: "Use o novo PIN no próximo acesso." });
      }
    },
    onError: (err: Error) => toast.error("Erro ao salvar", { description: err.message }),
  });

  const dirty =
    form.clubName !== initial.clubName ||
    form.openTime !== initial.openTime ||
    form.closeTime !== initial.closeTime ||
    form.slotMinutes !== String(initial.slotMinutes);

  return (
    <>
      {/* Club */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Store className="size-3.5" /> Clube
        </h2>
        <div className="grid gap-1.5">
          <Label htmlFor="st-club" className="text-[13px] font-semibold">Nome do clube</Label>
          <Input
            id="st-club"
            className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
            value={form.clubName}
            onChange={(e) => setForm({ ...form, clubName: e.target.value })}
          />
        </div>
      </section>

      {/* Schedule */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Clock className="size-3.5" /> Grade de horários
        </h2>
        <div className="grid grid-cols-2 gap-3.5">
          <div className="grid gap-1.5">
            <Label htmlFor="st-open" className="text-[13px] font-semibold">Abertura</Label>
            <Input
              id="st-open"
              type="time"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
              value={form.openTime}
              onChange={(e) => setForm({ ...form, openTime: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="st-close" className="text-[13px] font-semibold">Fechamento</Label>
            <Input
              id="st-close"
              type="time"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
              value={form.closeTime}
              onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label className="text-[13px] font-semibold">Duração de cada bloco</Label>
          <Select value={form.slotMinutes} onValueChange={(v) => setForm({ ...form, slotMinutes: v })}>
            <SelectTrigger className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-[18px]">
              <SelectItem value="30">30 minutos</SelectItem>
              <SelectItem value="60">1 hora (padrão)</SelectItem>
              <SelectItem value="90">1 hora e meia</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-[11px] text-muted-foreground">
            Os blocos aparecem no app como opções de reserva encadeáveis.
          </p>
        </div>
        <Button
          className="pill h-12 font-semibold shadow-lg shadow-primary/25 self-start px-7"
          disabled={!dirty || saveMutation.isPending}
          onClick={() =>
            saveMutation.mutate({
              clubName: form.clubName.trim(),
              openTime: form.openTime,
              closeTime: form.closeTime,
              slotMinutes: Number(form.slotMinutes),
            })
          }
        >
          {saveMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Salvar ajustes
        </Button>
      </section>

      {/* Security */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <KeyRound className="size-3.5" /> Segurança
        </h2>
        <div className="grid gap-1.5">
          <Label htmlFor="st-pin" className="text-[13px] font-semibold">Novo PIN de acesso (4–8 dígitos)</Label>
          <div className="flex gap-2.5">
            <Input
              id="st-pin"
              inputMode="numeric"
              pattern="\d*"
              maxLength={8}
              placeholder="••••"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5 tracking-[0.4em] font-bold"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
            />
            <Button
              variant="secondary"
              className="pill h-12 px-6 font-semibold shrink-0"
              disabled={newPin.length < 4 || saveMutation.isPending}
              onClick={() => saveMutation.mutate({ adminPin: newPin })}
            >
              Atualizar PIN
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export function AdminSettings({ pin }: { pin: string }) {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({ queryKey: qk.settings, queryFn: fetchSettings });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-pin": pin },
        body: JSON.stringify({ action: "reset-demo" }),
      });
      if (!res.ok) throw new Error("Falha ao restaurar dados");
    },
    onSuccess: () => {
      toast.success("Dados de demonstração restaurados");
      queryClient.invalidateQueries();
    },
    onError: (err: Error) => toast.error("Erro", { description: err.message }),
  });

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Ajustes</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Configure o clube e a grade de horários</p>
      </div>

      {isLoading || !settings ? (
        <div className="flex flex-col gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass rounded-[26px] h-44 animate-pulse" />
          ))}
        </div>
      ) : (
        <SettingsForm key={`${settings.clubName}-${settings.openTime}-${settings.closeTime}-${settings.slotMinutes}`} pin={pin} initial={settings} />
      )}

      <Separator />

      {/* Danger zone */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-3.5 border-destructive/25">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-destructive">Zona de risco</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Restaura quadras e reservas de demonstração, apagando quaisquer alterações feitas. Útil para
          reapresentar o protótipo.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              className="pill h-12 font-semibold self-start px-7"
              disabled={resetMutation.isPending}
            >
              {resetMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RotateCcw className="size-4" />
              )}
              Restaurar dados de demonstração
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-[24px] max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle className="onui-title">Restaurar demonstração?</AlertDialogTitle>
              <AlertDialogDescription>
                Todas as quadras e reservas atuais serão substituídas pelos dados originais de demonstração.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row gap-2.5 sm:justify-center">
              <AlertDialogCancel className="pill mt-0 font-semibold">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="pill font-semibold bg-destructive text-white hover:bg-destructive/90"
                onClick={() => resetMutation.mutate()}
              >
                Restaurar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  );
}
