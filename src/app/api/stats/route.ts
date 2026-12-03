import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeed } from "@/lib/seed";
import { isAdminRequest } from "@/lib/admin-auth";
import { generateSlots, timeToMinutes } from "@/lib/slots";

export const dynamic = "force-dynamic";

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET(req: NextRequest) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  await ensureSeed();

  const today = dateKey(new Date());
  const days: { date: string; count: number; revenue: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dateKey(d), count: 0, revenue: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.date, d]));

  const sinceDate = days[0].date;
  const all = await db.reservation.findMany({
    where: { date: { gte: sinceDate }, status: "confirmed" },
    include: { court: true },
  });

  const courts = await db.court.findMany();
  const activeCourts = courts.filter((c) => c.active);

  const courtStats = new Map<string, { courtName: string; count: number; revenue: number }>();
  for (const c of courts) courtStats.set(c.id, { courtName: c.name, count: 0, revenue: 0 });

  let todayCount = 0;
  let todayRevenue = 0;
  let monthCount = 0;
  let monthRevenue = 0;
  let todayBookedSlots = 0;

  const monthPrefix = today.slice(0, 7);

  for (const r of all) {
    const dayEntry = dayMap.get(r.date);
    if (dayEntry) {
      dayEntry.count += 1;
      dayEntry.revenue += r.totalPrice;
    }
    if (r.date === today) {
      todayCount += 1;
      todayRevenue += r.totalPrice;
      const hours = (timeToMinutes(r.endTime) - timeToMinutes(r.startTime)) / 60;
      todayBookedSlots += hours;
    }
    if (r.date.startsWith(monthPrefix)) {
      monthCount += 1;
      monthRevenue += r.totalPrice;
    }
    const cs = courtStats.get(r.courtId);
    if (cs) {
      cs.count += 1;
      cs.revenue += r.totalPrice;
    }
  }

  const settings = await db.settings.findUnique({ where: { id: "main" } });
  const slotMinutes = settings?.slotMinutes ?? 60;
  const slotsPerCourt = generateSlots(settings?.openTime ?? "06:00", settings?.closeTime ?? "23:00", slotMinutes).length;
  const totalCapacityToday = slotsPerCourt * Math.max(activeCourts.length, 1);
  const occupancyToday = Math.min(100, Math.round((todayBookedSlots / totalCapacityToday) * 100));

  // Upcoming confirmed reservations (today onwards), next 8
  const upcomingRows = await db.reservation.findMany({
    where: { status: "confirmed", date: { gte: today } },
    include: { court: true },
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
    upcoming: upcomingRows.map((r) => ({
      id: r.id,
      courtId: r.courtId,
      customerName: r.customerName,
      customerEmail: r.customerEmail,
      customerPhone: r.customerPhone,
      date: r.date,
      startTime: r.startTime,
      endTime: r.endTime,
      status: r.status,
      totalPrice: r.totalPrice,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
      courtName: r.court.name,
      surface: r.court.surface,
    })),
  });
}
