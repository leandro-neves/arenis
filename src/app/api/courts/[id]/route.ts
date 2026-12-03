import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, isGlobalAdmin, managesCourt } from "@/lib/auth";
import { serializeCourt } from "@/lib/serialize";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  if (!isGlobalAdmin(user) && !(await managesCourt(user, id))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.type !== undefined) data.type = String(body.type).toUpperCase();
  if (body.surface !== undefined) data.surface = String(body.surface).toUpperCase();
  if (body.pricePerHour !== undefined) data.pricePerHour = Number(body.pricePerHour);
  if (body.image !== undefined) data.image = body.image || null;
  if (body.timeSlots !== undefined) data.timeSlots = body.timeSlots ? JSON.stringify(body.timeSlots) : null;
  if (body.bookingMode !== undefined) data.bookingMode = String(body.bookingMode).toUpperCase();
  if (body.slotDurationMinutes !== undefined) {
    data.slotDurationMinutes = body.slotDurationMinutes != null ? Number(body.slotDurationMinutes) : null;
  }
  if (body.address !== undefined) data.address = body.address || null;
  if (body.googleMapsUrl !== undefined) data.googleMapsUrl = body.googleMapsUrl || null;
  if (body.instagramUrl !== undefined) data.instagramUrl = body.instagramUrl || null;
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

  try {
    const court = await db.court.update({ where: { id }, data });
    return NextResponse.json({ court: serializeCourt(court) });
  } catch {
    return NextResponse.json({ error: "Quadra não encontrada" }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getSessionUser(req);
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  try {
    await db.court.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "P2003") {
      return NextResponse.json(
        { error: "A quadra possui reservas ou vínculos — desative-a em vez de excluir" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Quadra não encontrada" }, { status: 404 });
  }
}
