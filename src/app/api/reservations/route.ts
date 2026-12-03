import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { serializeBooking, parseTimeSlots } from "@/lib/serialize";
import {
  allowedSlotsForDate,
  courtSlotMinutes,
  minutesToTime,
  rangesOverlap,
  slotsAreConsecutive,
  slotsToRange,
  timeToMinutes,
} from "@/lib/slots";

export const dynamic = "force-dynamic";

class SlotConflictError extends Error {}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const courtId = sp.get("courtId");
  const date = sp.get("date");
  const from = sp.get("from");
  const to = sp.get("to");
  const ids = sp.get("ids");
  const mine = sp.get("mine") === "1";

  const user = await getSessionUser(req);

  // A grade pública (courtId+date) é aberta; listagens amplas ou "minhas reservas" exigem login.
  const publicGrid = !!courtId && !!date && !mine;
  if (!publicGrid && !user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const where: Record<string, unknown> = {};
  if (mine && user) {
    where.OR = [{ userId: user.id }, { opponentId: user.id }];
  }
  if (courtId) where.courtId = courtId;
  if (date) {
    where.date = date;
  } else if (from || to) {
    where.date = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) };
  }
  if (ids) where.id = { in: ids.split(",").filter(Boolean) };
  // Fora da grade pública, um usuário autenticado pode pedir o histórico (status=all)
  if (sp.get("status") !== "all" || !user) {
    where.status = "CONFIRMED";
  }

  const bookings = await db.booking.findMany({
    where,
    include: { court: true, user: true, opponent: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  // Bloqueios de agenda para a grade de horários
  let blockedSlots: { startTime: string | null; reason: string | null }[] = [];
  if (courtId && date) {
    const blocks = await db.courtAvailability.findMany({
      where: { courtId, date, isBlocked: true },
    });
    blockedSlots = blocks.map((b) => ({ startTime: b.startTime, reason: b.reason }));
  }

  return NextResponse.json({
    reservations: bookings.map(serializeBooking),
    blockedSlots,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Faça login para reservar" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
  }
  const { courtId, date, slots, notes, opponentId } = body;

  if (!courtId || !date || !Array.isArray(slots) || slots.length === 0) {
    return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }
  if (opponentId && opponentId === user.id) {
    return NextResponse.json({ error: "O adversário deve ser outro jogador" }, { status: 400 });
  }

  const court = await db.court.findUnique({ where: { id: courtId } });
  if (!court || !court.isActive) {
    return NextResponse.json({ error: "Quadra indisponível" }, { status: 400 });
  }

  const slotMinutes = courtSlotMinutes(court);
  const uniqueSlots = [...new Set<string>(slots as string[])].sort(
    (a, b) => timeToMinutes(a) - timeToMinutes(b)
  );
  if (!slotsAreConsecutive(uniqueSlots, slotMinutes)) {
    return NextResponse.json({ error: "Selecione horários consecutivos" }, { status: 400 });
  }

  // Agenda da quadra: horários de início permitidos para o dia da semana
  const allowed = allowedSlotsForDate(
    { timeSlots: parseTimeSlots(court.timeSlots), slotDurationMinutes: court.slotDurationMinutes },
    date
  );
  if (allowed.length > 0 && uniqueSlots.some((s) => !allowed.includes(s))) {
    return NextResponse.json({ error: "Horário fora da agenda da quadra" }, { status: 400 });
  }

  const { startTime, endTime } = slotsToRange(uniqueSlots, slotMinutes);

  if (opponentId) {
    const opponent = await db.user.findUnique({ where: { id: opponentId } });
    if (!opponent || !opponent.isActive) {
      return NextResponse.json({ error: "Adversário inválido" }, { status: 400 });
    }
  }

  const hours = (uniqueSlots.length * slotMinutes) / 60;
  const totalPrice = Number((court.pricePerHour * hours).toFixed(2));

  try {
    const reservation = await db.$transaction(
      async (tx) => {
        // Conflito com reservas confirmadas na mesma quadra/data
        const existing = await tx.booking.findMany({
          where: { courtId, date, status: "CONFIRMED" },
        });
        const conflict = existing.some((r) =>
          rangesOverlap(startTime, endTime, r.startTime, r.endTime)
        );
        if (conflict) throw new SlotConflictError();

        // Conflito com bloqueios de agenda (dia inteiro ou slot)
        const blocks = await tx.courtAvailability.findMany({
          where: { courtId, date, isBlocked: true },
        });
        const blocked = blocks.some((b) => {
          if (b.startTime === null) return true; // dia inteiro
          const blockEnd =
            b.endTime && b.endTime > b.startTime
              ? b.endTime
              : minutesToTime(timeToMinutes(b.startTime) + slotMinutes);
          return rangesOverlap(startTime, endTime, b.startTime, blockEnd);
        });
        if (blocked) throw new SlotConflictError();

        return tx.booking.create({
          data: {
            courtId,
            userId: user.id,
            opponentId: opponentId || null,
            date,
            startTime,
            endTime,
            status: "CONFIRMED",
            totalPrice,
            notes: notes || null,
          },
          include: { court: true, user: true, opponent: true },
        });
      },
      { isolationLevel: "Serializable" }
    );

    return NextResponse.json({ reservation: serializeBooking(reservation) }, { status: 201 });
  } catch (e) {
    if (e instanceof SlotConflictError) {
      return NextResponse.json({ error: "Já existe uma reserva nesse horário" }, { status: 409 });
    }
    if ((e as { code?: string }).code === "P2034") {
      return NextResponse.json(
        { error: "Conflito de agenda por acessos simultâneos — tente novamente" },
        { status: 409 }
      );
    }
    console.error("[reservations.POST]", e);
    return NextResponse.json({ error: "Erro ao criar reserva" }, { status: 500 });
  }
}
