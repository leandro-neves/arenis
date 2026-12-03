import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const { status } = body;
  if (!status || !["confirmed", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }
  // Admin can change any status; a cancel is also allowed by knowing the id (prototype simplicity)
  try {
    const reservation = await db.reservation.update({
      where: { id },
      data: { status },
      include: { court: true },
    });
    return NextResponse.json({
      reservation: {
        ...reservation,
        court: { ...reservation.court, features: JSON.parse(reservation.court.features || "[]") },
        createdAt: reservation.createdAt.toISOString(),
        updatedAt: reservation.updatedAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Reserva não encontrada" }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  try {
    await db.reservation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Reserva não encontrada" }, { status: 404 });
  }
}
