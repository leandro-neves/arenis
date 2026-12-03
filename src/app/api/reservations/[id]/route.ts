import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, isGlobalAdmin, managesCourt } from "@/lib/auth";
import { serializeBooking } from "@/lib/serialize";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const VALID_STATUSES = ["CONFIRMED", "COMPLETED", "CANCELLED"];

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = body?.status;
  if (!status || !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking) {
    return NextResponse.json({ error: "Reserva não encontrada" }, { status: 404 });
  }

  // Cancelamento: dono da reserva ou gestão da quadra.
  // Padrão do sistema real: remove a reserva e registra em cancellation_logs.
  if (status === "CANCELLED") {
    const canCancel = booking.userId === user.id || (await managesCourt(user, booking.courtId));
    if (!canCancel) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
    }
    await db.$transaction([
      db.cancellationLog.create({
        data: {
          userId: booking.userId,
          courtId: booking.courtId,
          date: booking.date,
          startTime: booking.startTime,
          opponentId: booking.opponentId,
          counted: true,
        },
      }),
      db.booking.delete({ where: { id } }),
    ]);
    return NextResponse.json({ ok: true, cancelled: true });
  }

  // CONFIRMED / COMPLETED: somente ADMIN global
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }
  const updated = await db.booking.update({
    where: { id },
    data: { status },
    include: { court: true, user: true, opponent: true },
  });
  return NextResponse.json({ reservation: serializeBooking(updated) });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getSessionUser(req);
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;
  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking) {
    return NextResponse.json({ error: "Reserva não encontrada" }, { status: 404 });
  }
  await db.$transaction([
    db.cancellationLog.create({
      data: {
        userId: booking.userId,
        courtId: booking.courtId,
        date: booking.date,
        startTime: booking.startTime,
        opponentId: booking.opponentId,
        counted: true,
      },
    }),
    db.booking.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
}
