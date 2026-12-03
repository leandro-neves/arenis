"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  ChevronRight,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { TennisBall } from "@/components/tennis/visuals";
import { AuthForm } from "@/components/tennis/auth-form";
import { fetchMe, logout, qk } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { isAdminLike } from "@/lib/roles";
import type { SessionUser } from "@/lib/types";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  COURT_ADMIN: "Admin de quadra",
  PLAYER: "Jogador(a)",
};

export function ProfileView() {
  const { theme, setTheme } = useTheme();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setMode = useAppStore((s) => s.setMode);
  const setAdminView = useAppStore((s) => s.setAdminView);

  // Sessão real: valida o cookie e mantém o store sincronizado
  const { data: session } = useQuery({ queryKey: qk.me, queryFn: fetchMe });

  useEffect(() => {
    if (session !== undefined && session !== user) setUser(session);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const display: SessionUser | null = session ?? user;
  const isDark = theme === "dark";

  async function doLogout() {
    try {
      await logout();
      setUser(null);
      setMode("user");
      toast.success("Você saiu da sua conta");
    } catch (err) {
      toast.error("Erro ao sair", { description: (err as Error).message });
    }
  }

  if (!display) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="onui-title text-2xl text-foreground">Entrar</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Use sua conta do clube para reservar e ver suas sessões
          </p>
        </div>
        <section className="glass inner-highlight rounded-[26px] p-6 flex flex-col gap-5">
          <AuthForm />
        </section>
        <section className="glass rounded-[26px] p-5 flex items-center gap-3 text-muted-foreground">
          <TennisBall className="size-5 shrink-0" />
          <p className="text-xs leading-relaxed">
            Ainda não tem conta? O cadastro é feito pela administração do clube.
          </p>
        </section>
      </div>
    );
  }

  const initial = display.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Perfil</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Sua conta no clube</p>
      </div>

      {/* Avatar card */}
      <section className="glass inner-highlight rounded-[26px] p-6 flex items-center gap-4">
        <div className="relative">
          <div className="grid size-16 place-items-center rounded-[22px] bg-primary/12 border border-primary/15 onui-title text-2xl text-primary">
            {initial}
          </div>
          <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-tennis text-tennis-foreground border-[3px] border-background">
            <TennisBall className="size-3.5" />
          </span>
        </div>
        <div className="min-w-0">
          <p className="font-bold text-foreground text-lg leading-tight truncate">{display.name}</p>
          <p className="text-sm text-muted-foreground truncate">
            @{display.username}
            {display.email ? ` · ${display.email}` : ""}
          </p>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="pill bg-primary/12 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-bold">
              {ROLE_LABELS[display.role] ?? display.role}
            </span>
            <span className="pill glass-chip px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
              Nível {display.level}
            </span>
          </div>
        </div>
      </section>

      {/* Contact info (gerenciado pela administração) */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-3">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          Dados da conta
        </h2>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">Telefone</span>
          <span className="font-semibold text-foreground">{display.phone ?? "—"}</span>
        </div>
        <Separator />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Para atualizar seus dados, fale com a administração do clube.
        </p>
      </section>

      {/* Preferences */}
      <section className="glass rounded-[26px] overflow-hidden">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground px-5 pt-5 pb-2">
          Preferências
        </h2>
        <div className="px-5 pb-5">
          <div className="flex items-center gap-3.5 py-3.5">
            <div className="grid size-10 place-items-center rounded-[14px] bg-primary/10 text-primary">
              <Moon className="size-5 dark:hidden" />
              <Sun className="size-5 hidden dark:block" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground text-[15px] leading-tight">Tema escuro</p>
              <p className="text-xs text-muted-foreground">Vidro fosco em tom noturno</p>
            </div>
            <Switch
              checked={isDark}
              onCheckedChange={(v) => setTheme(v ? "dark" : "light")}
              aria-label="Alternar tema escuro"
            />
          </div>
        </div>
      </section>

      {/* Admin entry */}
      {isAdminLike(display) && (
        <section
          role="button"
          tabIndex={0}
          aria-label="Abrir painel administrativo"
          onClick={() => {
            setMode("admin");
            setAdminView("dashboard");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setMode("admin");
              setAdminView("dashboard");
            }
          }}
          className="glass rounded-[26px] p-5 flex items-center gap-4 cursor-pointer transition-transform active:scale-[0.98] hover:border-primary/30"
        >
          <div className="grid size-12 place-items-center rounded-[16px] bg-tennis/25 border border-tennis/30">
            <ShieldCheck className="size-5 text-tennis-foreground" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-foreground leading-tight">Painel administrativo</p>
            <p className="text-xs text-muted-foreground mt-0.5">Gestão de quadras, reservas e métricas</p>
          </div>
          <ChevronRight className="size-5 text-muted-foreground" />
        </section>
      )}

      {/* Logout */}
      <Button
        variant="ghost"
        onClick={doLogout}
        className="pill h-12 rounded-[20px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="size-4" /> Sair da conta
      </Button>

      <section className="glass rounded-[26px] p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-muted-foreground">
          <ChevronRight className="size-4 text-primary rotate-180" />
          <span className="text-xs font-medium">RGTA Caraguatatuba — sistema de reservas</span>
        </div>
      </section>
    </div>
  );
}
