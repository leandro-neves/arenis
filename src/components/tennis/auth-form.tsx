"use client";

import { useState } from "react";
import { KeyRound, Loader2, LogIn, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { isAdminLike } from "@/lib/roles";

/** Formulário de login real (usuário/senha da tabela users do RGTA) */
export function AuthForm({
  onSuccess,
  openAdmin,
}: {
  onSuccess?: () => void;
  openAdmin?: boolean;
}) {
  const setUser = useAppStore((s) => s.setUser);
  const setMode = useAppStore((s) => s.setMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password || pending) return;
    setPending(true);
    try {
      const user = await login(username.trim(), password);
      setUser(user);
      if (openAdmin && isAdminLike(user)) {
        setMode("admin");
      }
      toast.success(`Bem-vindo(a), ${user.name.split(" ")[0]}!`);
      onSuccess?.();
    } catch (err) {
      toast.error("Não foi possível entrar", { description: (err as Error).message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" aria-label="Entrar na conta">
      <div className="grid gap-1.5">
        <Label htmlFor="auth-user" className="text-[13px] font-semibold">Usuário ou e-mail</Label>
        <div className="relative">
          <UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id="auth-user"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="seu.usuario"
            className="pl-10 h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="auth-pass" className="text-[13px] font-semibold">Senha</Label>
        <div className="relative">
          <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id="auth-pass"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            className="pl-10 h-12 rounded-[16px] bg-white/50 dark:bg-white/5"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      </div>
      <Button type="submit" size="lg" disabled={pending || !username.trim() || !password} className="pill h-12 font-semibold shadow-lg shadow-primary/25">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
        Entrar
      </Button>
    </form>
  );
}
