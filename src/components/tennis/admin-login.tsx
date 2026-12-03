"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Delete, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { verifyPin } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Brand } from "@/components/tennis/visuals";
import { cn } from "@/lib/utils";

/** Numeric keypad PIN login — One UI style */
export function AdminLogin() {
  const setAdminPin = useAppStore((s) => s.setAdminPin);
  const [pin, setPin] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);

  async function submit(finalPin: string) {
    setChecking(true);
    setError(false);
    const ok = await verifyPin(finalPin);
    setChecking(false);
    if (ok) {
      setAdminPin(finalPin);
      toast.success("Bem-vindo ao painel", { description: "Acesso administrativo liberado." });
    } else {
      setError(true);
      setPin("");
      setTimeout(() => setError(false), 600);
    }
  }

  function press(digit: string) {
    if (checking) return;
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length === 4) submit(next);
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "glass-strong inner-highlight w-full max-w-sm rounded-[30px] p-8 flex flex-col items-center gap-6",
          error && "border-destructive/50"
        )}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-16 place-items-center rounded-[22px] bg-tennis/25 border border-tennis/30">
            <ShieldCheck className="size-7 text-tennis-foreground" />
          </div>
          <Brand />
          <div className="text-center">
            <h1 className="onui-title text-xl text-foreground">Painel administrativo</h1>
            <p className="text-sm text-muted-foreground mt-1">Digite o PIN de acesso</p>
          </div>
        </div>

        {/* PIN dots */}
        <div className={cn("flex items-center gap-3.5", error && "animate-pulse")}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "size-3.5 rounded-full border-2 transition-all duration-150",
                error
                  ? "border-destructive bg-destructive/30"
                  : pin.length > i
                    ? "border-primary bg-primary scale-110"
                    : "border-muted-foreground/40 bg-transparent"
              )}
              aria-hidden="true"
            />
          ))}
          <span className="sr-only" role="status">
            {pin.length} de 4 dígitos digitados
          </span>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button
              key={d}
              onClick={() => press(d)}
              className="glass-chip h-14 rounded-[18px] text-xl font-bold text-foreground transition-all active:scale-95 hover:border-primary/40"
            >
              {d}
            </button>
          ))}
          <span /> {/* spacer */}
          <button
            onClick={() => press("0")}
            className="glass-chip h-14 rounded-[18px] text-xl font-bold text-foreground transition-all active:scale-95 hover:border-primary/40"
          >
            0
          </button>
          <button
            onClick={() => setPin((p) => p.slice(0, -1))}
            aria-label="Apagar dígito"
            className="glass-chip h-14 rounded-[18px] grid place-items-center text-muted-foreground transition-all active:scale-95 hover:border-primary/40"
          >
            <Delete className="size-5" />
          </button>
        </div>

        {checking && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Verificando…
          </p>
        )}

        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Lock className="size-3" />
          Protótipo — PIN padrão de demonstração: <strong className="text-foreground font-bold">1234</strong>
        </div>

        <Button
          variant="ghost"
          className="pill w-full text-muted-foreground"
          onClick={() => useAppStore.getState().setMode("user")}
        >
          ← Voltar ao app
        </Button>
      </motion.div>
    </div>
  );
}
