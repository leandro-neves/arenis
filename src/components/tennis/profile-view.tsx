"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import {
  Check,
  ChevronRight,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { TennisBall } from "@/components/tennis/visuals";
import { useAppStore } from "@/lib/store";

export function ProfileView() {
  const { theme, setTheme } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const setMode = useAppStore((s) => s.setMode);
  const setAdminView = useAppStore((s) => s.setAdminView);

  const [form, setForm] = useState({
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    phone: profile?.phone ?? "",
  });

  const isDark = theme === "dark";
  const initial = (profile?.name || form.name || "?").trim().charAt(0).toUpperCase();

  function save() {
    if (form.name.trim().length < 2 || !/\S+@\S+\.\S+/.test(form.email)) {
      toast.error("Verifique os campos", { description: "Nome e um e-mail válido são obrigatórios." });
      return;
    }
    setProfile({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
    toast.success("Perfil salvo", { description: "Suas reservas usarão esses dados." });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="onui-title text-2xl text-foreground">Perfil</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Seus dados para agilizar as reservas</p>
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
          <p className="font-bold text-foreground text-lg leading-tight truncate">
            {profile?.name || "Jogador(a) de tênis"}
          </p>
          <p className="text-sm text-muted-foreground truncate">{profile?.email || "sem e-mail informado"}</p>
        </div>
      </section>

      {/* Form */}
      <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <UserRound className="size-3.5" /> Dados pessoais
        </h2>
        <div className="grid gap-3.5">
          <div className="grid gap-1.5">
            <Label htmlFor="pf-name" className="text-[13px] font-semibold">Nome</Label>
            <Input
              id="pf-name"
              autoComplete="name"
              placeholder="Seu nome completo"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pf-email" className="text-[13px] font-semibold">E-mail</Label>
            <Input
              id="pf-email"
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pf-phone" className="text-[13px] font-semibold">WhatsApp</Label>
            <Input
              id="pf-phone"
              type="tel"
              autoComplete="tel"
              placeholder="(11) 90000-0000"
              className="h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>
        <Button className="pill h-12 font-semibold shadow-lg shadow-primary/25" onClick={save}>
          <Save className="size-4" /> Salvar perfil
        </Button>
      </section>

      {/* Preferences — One UI settings style list */}
      <section className="glass rounded-[26px] overflow-hidden">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground px-5 pt-5 pb-2 flex items-center gap-1.5">
          Preferências
        </h2>
        <div className="px-5">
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

      {/* Footer note */}
      <section className="glass rounded-[26px] p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-muted-foreground">
          <Check className="size-4 text-primary" />
          <span className="text-xs font-medium">Protótipo quadra. v1.0 — dados de demonstração</span>
        </div>
      </section>
    </div>
  );
}
