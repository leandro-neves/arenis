import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.surface !== undefined) data.surface = String(body.surface);
  if (body.pricePerHour !== undefined) data.pricePerHour = Number(body.pricePerHour);
  if (body.description !== undefined) data.description = body.description || null;
  if (body.features !== undefined) data.features = JSON.stringify(body.features);
  if (body.active !== undefined) data.active = Boolean(body.active);
  try {
    const court = await db.court.update({ where: { id }, data });
    return NextResponse.json({
      court: { ...court, features: JSON.parse(court.features || "[]") },
    });
  } catch {
    return NextResponse.json({ error: "Quadra não encontrada" }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  try {
    await db.court.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Quadra não encontrada" }, { status: 404 });
  }
}
