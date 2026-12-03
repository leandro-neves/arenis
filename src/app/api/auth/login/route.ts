import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSessionToken, setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
  }
  const identifier = (body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!identifier || !password) {
    return NextResponse.json({ error: "Informe usuário e senha" }, { status: 400 });
  }

  const user = await db.user.findFirst({
    where: identifier.includes("@") ? { email: identifier } : { username: identifier },
  });

  // Mensagem genérica: não revela se a conta existe
  const valid = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !valid) {
    return NextResponse.json({ error: "Usuário ou senha inválidos" }, { status: 401 });
  }
  if (!user.isActive || user.status !== "APPROVED") {
    return NextResponse.json(
      { error: "Conta inativa ou pendente de aprovação. Fale com a administração." },
      { status: 403 }
    );
  }

  const { password: _password, ...safe } = user;
  const res = NextResponse.json({ user: safe });
  setSessionCookie(res, createSessionToken(user.id));
  return res;
}
