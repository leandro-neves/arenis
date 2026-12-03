"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Info, Loader2, Save, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { fetchSettings, qk, saveSettings } from "@/lib/api";
import type { Settings } from "@/lib/types";

export function AdminSettings() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({ queryKey: qk.settings, queryFn: fetchSettings });
  const [blockingOverride, setBlockingOverride] = useState<boolean | null>(null);

  const saveMutation = useMutation({
    mutationFn: (payload: { blockingOverride: boolean }) => saveSettings(payload),
    onSuccess: (data: Settings) => {
      toast.success("Ajustes salvos");
      setBlockingOverride(data.blockingOverride);
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (err: Error) => toast.error("Erro ao salvar", { description: err.message }),
  });

  const effectiveBlocking = blockingOverride ?? settings?.blockingOverride ?? false;

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Ajustes</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Configurações operacionais do sistema</p>
      </div>

      {isLoading || !settings ? (
        <div className="flex flex-col gap-5">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="glass rounded-[26px] h-36 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Agendamentos */}
          <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-3">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CalendarClock className="size-3.5" /> Grade de horários
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A agenda de cada quadra é definida por <strong className="text-foreground">dia da semana</strong>{" "}
              no cadastro da quadra (<code className="text-[12px]">timeSlots</code>), e a duração de cada bloco
              pela configuração <code className="text-[12px]">slotDurationMinutes</code> (padrão: 90 min).
              Edite as agendas pelo painel do sistema do clube.
            </p>
          </section>

          {/* Bloqueio global */}
          <section className="glass rounded-[26px] p-5 sm:p-6 flex items-center gap-4">
            <div className="grid size-11 place-items-center rounded-[14px] bg-primary/10 text-primary shrink-0">
              <ShieldOff className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-[15px] leading-tight">Bloqueio global de agenda</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Sobrescreve bloqueios de agenda do sistema (chave <code className="text-[11px]">blocking_override</code>)
              </p>
            </div>
            <Switch
              checked={effectiveBlocking}
              onCheckedChange={(v) => saveMutation.mutate({ blockingOverride: v })}
              disabled={saveMutation.isPending}
              aria-label="Bloqueio global de agenda"
            />
          </section>

          {/* Info: contas */}
          <section className="glass rounded-[26px] p-5 sm:p-6 flex items-start gap-3.5">
            <Info className="size-4 text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              O acesso administrativo usa <strong className="text-foreground">contas reais do clube</strong>{" "}
              (papel ADMIN ou COURT_ADMIN) — não há mais PIN de demonstração. Cadastro e aprovação de
              jogadores permanecem no sistema do clube.
            </p>
          </section>

          {saveMutation.isPending && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Salvando…
            </p>
          )}

          <div className="flex items-center gap-2 text-muted-foreground">
            <Save className="size-3.5" />
            <span className="text-[11px]">As alterações valem para todo o sistema imediatamente.</span>
          </div>
        </>
      )}
    </div>
  );
}
