import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeed } from "@/lib/seed";
import { rangesOverlap, slotsAreConsecutive, slotsToRange } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await ensureSeed();
  const sp = req.nextUrl.searchParams;
  const courtId = sp.get("courtId");
  const date = sp.get("date");
  const email = sp.get("email");
  const ids = sp.get("ids");
  const status = sp.get("status");

  const where: Record<string, unknown> = {};
  if (status !== "all") where.status = "confirmed";
  if (courtId) where.courtId = courtId;
  if (date) where.date = date;
  if (email) where.customerEmail = email;
  if (ids) where.id = { in: ids.split(",").filter(Boolean) };

  const reservations = await db.reservation.findMany({
    where,
    include: { court: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
  return NextResponse.json({
    reservations: reservations.map((r) => ({
      ...r,
      court: { ...r.court, features: JSON.parse(r.court.features || "[]") },
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const body = await req.json();
  const { courtId, date, slots, customerName, customerEmail, customerPhone, notes } = body;

  if (!courtId || !date || !Array.isArray(slots) || slots.length === 0) {
    return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
  }
  if (!customerName || !customerEmail) {
    return NextResponse.json({ error: "Informe nome e e-mail" }, { status: 400 });
  }

  const settings = await db.settings.findUnique({ where: { id: "main" } });
  const slotMinutes = settings?.slotMinutes ?? 60;

  if (!slotsAreConsecutive(slots, slotMinutes)) {
    return NextResponse.json(
      { error: "Selecione horários consecutivos" },
      { status: 400 }
    );
  }

  const court = await db.court.findUnique({ where: { id: courtId } });
  if (!court || !court.active) {
    return NextResponse.json({ error: "Quadra indisponível" }, { status: 400 });
  }

  const { startTime, endTime } = slotsToRange(slots, slotMinutes);

  // Overlap check against confirmed reservations on the same court/date
  const existing = await db.reservation.findMany({
    where: { courtId, date, status: "confirmed" },
  });
  const conflict = existing.some((r) =>
    rangesOverlap(startTime, endTime, r.startTime, r.endTime)
  );
  if (conflict) {
    return NextResponse.json(
      { error: "Já existe uma reserva nesse horário" },
      { status: 409 }
    );
  }

  const hours = slots.length * (slotMinutes / 60);
  const totalPrice = Number((court.pricePerHour * hours).toFixed(2));

  const reservation = await db.reservation.create({
    data: {
      courtId,
      customerName,
      customerEmail,
      customerPhone: customerPhone || null,
      notes: notes || null,
      date,
      startTime,
      endTime,
      status: "confirmed",
      totalPrice,
    },
    include: { court: true },
  });

  return NextResponse.json(
    {
      reservation: {
        ...reservation,
        court: { ...reservation.court, features: JSON.parse(reservation.court.features || "[]") },
        createdAt: reservation.createdAt.toISOString(),
        updatedAt: reservation.updatedAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
