import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, isGlobalAdmin, isAdminLike } from "@/lib/auth";
import { serializeCourt } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  if (includeAll) {
    const user = await getSessionUser(req);
    if (!isAdminLike(user)) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
  }
  const courts = await db.court.findMany({
    where: includeAll ? {} : { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ courts: courts.map(serializeCourt) });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!isGlobalAdmin(user)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const body = await req.json();
  const { name, surface, pricePerHour, type, timeSlots, bookingMode, slotDurationMinutes, address, googleMapsUrl, instagramUrl, image } = body;
  if (!name || !surface || pricePerHour == null) {
    return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
  }
  const court = await db.court.create({
    data: {
      name: String(name),
      surface: String(surface).toUpperCase(),
      type: type ? String(type).toUpperCase() : "OUTDOOR",
      pricePerHour: Number(pricePerHour),
      timeSlots: timeSlots ? JSON.stringify(timeSlots) : null,
      bookingMode: bookingMode ? String(bookingMode).toUpperCase() : "MATCH",
      slotDurationMinutes: slotDurationMinutes != null ? Number(slotDurationMinutes) : null,
      address: address || null,
      googleMapsUrl: googleMapsUrl || null,
      instagramUrl: instagramUrl || null,
      image: image || null,
    },
  });
  return NextResponse.json({ court: serializeCourt(court) }, { status: 201 });
}
