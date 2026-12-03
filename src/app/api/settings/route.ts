import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, isGlobalAdmin } from "@/lib/auth";
import type { Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

// O banco real guarda configurações operacionais em system_settings (key/value).
// O protótipo usa uma casca compatível; horários de funcionamento agora vêm de courts.timeSlots.

export async function GET() {
  const rows = await db.systemSetting.findMany({ where: { key: "blocking_override" } });
  const settings: Settings = {
    clubName: "RGTA Caraguatatuba",
    openTime: "07:00",
    closeTime: "22:30",
    slotMinutes: 90,
    blockingOverride: rows[0]?.value === "true",
  };
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  if (body.blockingOverride !== undefined) {
    await db.systemSetting.upsert({
      where: { key: "blocking_override" },
      update: { value: String(Boolean(body.blockingOverride)), updatedBy: user!.id },
      create: { key: "blocking_override", value: String(Boolean(body.blockingOverride)), updatedBy: user!.id },
    });
  }
  const rows = await db.systemSetting.findMany({ where: { key: "blocking_override" } });
  const settings: Settings = {
    clubName: "RGTA Caraguatatuba",
    openTime: "07:00",
    closeTime: "22:30",
    slotMinutes: 90,
    blockingOverride: rows[0]?.value === "true",
  };
  return NextResponse.json({ settings });
}
