import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, isGlobalAdmin } from "@/lib/auth";
import { allowedSlotsForDate, formatDateKey, timeToMinutes } from "@/lib/slots";
import { parseTimeSlots } from "@/lib/serialize";

export const dynamic = "force-dynamic";

function dateKey(d: Date): string {
  return formatDateKey(d);
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const today = dateKey(new Date());
  const days: { date: string; count: number; revenue: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dateKey(d), count: 0, revenue: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.date, d]));

  const sinceDate = days[0].date;
  // Reservas ativas ou já realizadas contam para receita/histórico
  const all = await db.booking.findMany({
    where: { date: { gte: sinceDate }, status: { in: ["CONFIRMED", "COMPLETED"] } },
    include: { court: true },
  });

  const courts = await db.court.findMany();
  const activeCourts = courts.filter((c) => c.isActive);

  const courtStats = new Map<string, { courtName: string; count: number; revenue: number }>();
  for (const c of courts) courtStats.set(c.id, { courtName: c.name, count: 0, revenue: 0 });

  let todayCount = 0;
  let todayRevenue = 0;
  let todayBookedHours = 0;
  let monthCount = 0;
  let monthRevenue = 0;
  const monthPrefix = today.slice(0, 7);

  for (const b of all) {
    const dayEntry = dayMap.get(b.date);
    if (dayEntry) {
      dayEntry.count += 1;
      dayEntry.revenue += b.totalPrice;
    }
    if (b.date === today) {
      todayCount += 1;
      todayRevenue += b.totalPrice;
      todayBookedHours += (timeToMinutes(b.endTime) - timeToMinutes(b.startTime)) / 60;
    }
    if (b.date.startsWith(monthPrefix)) {
      monthCount += 1;
      monthRevenue += b.totalPrice;
    }
    const cs = courtStats.get(b.courtId);
    if (cs) {
      cs.count += 1;
      cs.revenue += b.totalPrice;
    }
  }

  // Capacidade de hoje: slots permitidos por quadra (timeSlots) somados
  const totalCapacityToday = Math.max(
    activeCourts.reduce((sum, c) => sum + allowedSlotsForDate(parseTimeSlots(c.timeSlots), today).length, 0),
    1
  );
  const occupancyToday = Math.min(100, Math.round((todayBookedHours / totalCapacityToday) * 100));

  const upcomingRows = await db.booking.findMany({
    where: { status: "CONFIRMED", date: { gte: today } },
    include: { court: true, user: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    take: 8,
  });

  const topCourts = [...courtStats.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => ({ courtId: "", ...c }));

  return NextResponse.json({
    today: { count: todayCount, revenue: Number(todayRevenue.toFixed(2)) },
    month: { count: monthCount, revenue: Number(monthRevenue.toFixed(2)) },
    occupancyToday,
    activeCourts: activeCourts.length,
    totalCourts: courts.length,
    days,
    topCourts,
    upcoming: upcomingRows.map((b) => ({
      id: b.id,
      courtId: b.courtId,
      userId: b.userId,
      opponentId: b.opponentId,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.status,
      totalPrice: b.totalPrice,
      notes: b.notes,
      createdAt: b.createdAt.toISOString(),
      customerName: b.user.name,
      customerEmail: b.user.email,
      customerPhone: b.user.phone,
      courtName: b.court.name,
      surface: b.court.surface,
    })),
  });
}
