import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "rgta_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export type SessionUser = Omit<User, "password">;

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET não configurado (mínimo 16 caracteres)");
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + SESSION_TTL_SECONDS * 1000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(sig);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    if (!data.sub || !data.exp || Date.now() > data.exp) return null;
    return data.sub;
  } catch {
    return null;
  }
}

/** Usuário autenticado, ativo e aprovado — ou null. */
export async function getSessionUser(req: NextRequest): Promise<SessionUser | null> {
  const userId = verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive || user.status !== "APPROVED") return null;
  const { password: _password, ...safe } = user;
  return safe;
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function isGlobalAdmin(user: SessionUser | null): boolean {
  return user?.role === "ADMIN";
}

export function isAdminLike(user: SessionUser | null): boolean {
  return user?.role === "ADMIN" || user?.role === "COURT_ADMIN";
}

/** O usuário gerencia uma quadra específica? (ADMIN global, COURT_ADMIN via vínculo) */
export async function managesCourt(user: SessionUser, courtId: string): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  if (user.managedCourtId === courtId) return true;
  const link = await db.courtAdmin.findUnique({
    where: { userId_courtId: { userId: user.id, courtId } },
  });
  return !!link;
}
