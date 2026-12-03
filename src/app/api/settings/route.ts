import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeed, resetDemoData } from "@/lib/seed";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const s = await db.settings.findUnique({ where: { id: "main" } });
  if (!s) {
    return NextResponse.json({
      settings: { clubName: "Quadra Club", openTime: "06:00", closeTime: "23:00", slotMinutes: 60 },
    });
  }
  return NextResponse.json({
    settings: { clubName: s.clubName, openTime: s.openTime, closeTime: s.closeTime, slotMinutes: s.slotMinutes },
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  if (body?.action === "reset-demo") {
    await resetDemoData();
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Ação desconhecida" }, { status: 400 });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.clubName !== undefined) data.clubName = String(body.clubName);
  if (body.openTime !== undefined) data.openTime = String(body.openTime);
  if (body.closeTime !== undefined) data.closeTime = String(body.closeTime);
  if (body.slotMinutes !== undefined) data.slotMinutes = Number(body.slotMinutes);
  if (body.adminPin !== undefined) {
    const pin = String(body.adminPin);
    if (!/^\d{4,8}$/.test(pin)) {
      return NextResponse.json({ error: "PIN deve ter 4 a 8 dígitos" }, { status: 400 });
    }
    data.adminPin = pin;
  }
  const s = await db.settings.update({ where: { id: "main" }, data });
  return NextResponse.json({
    settings: { clubName: s.clubName, openTime: s.openTime, closeTime: s.closeTime, slotMinutes: s.slotMinutes },
  });
}
