"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/tennis/auth-form";
import { Brand } from "@/components/tennis/visuals";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Tela de login para a área administrativa (usuário/senha reais) */
export function AdminLogin() {
  const setMode = useAppStore((s) => s.setMode);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong inner-highlight w-full max-w-sm rounded-[30px] p-8 flex flex-col items-center gap-6"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-16 place-items-center rounded-[22px] bg-tennis/25 border border-tennis/30">
            <ShieldCheck className="size-7 text-tennis-foreground" />
          </div>
          <Brand />
          <div className="text-center">
            <h1 className="onui-title text-xl text-foreground">Painel administrativo</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Entre com sua conta de administração
            </p>
          </div>
        </div>

        <div className="w-full">
          <AuthForm openAdmin />
        </div>

        <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
          Acesso restrito a administradores do clube.
        </p>

        <button
          type="button"
          onClick={() => setMode("user")}
          className="pill w-full rounded-full py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Voltar ao app
        </button>
      </motion.div>
    </div>
  );
}
