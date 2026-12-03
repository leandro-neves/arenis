// Serializadores: convertem linhas Prisma para os tipos da API (datas ISO, JSON parseado)
import type { Court as DbCourt, Booking as DbBooking, User as DbUser } from "@prisma/client";
import type { Booking, BookingStatus, Court } from "@/lib/types";

export function parseTimeSlots(raw: string | null): Record<string, string[]> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // JSON inválido — trata como ausente
  }
  return null;
}

export function serializeCourt(c: DbCourt): Court {
  return {
    id: c.id,
    name: c.name,
    type: c.type,
    surface: c.surface,
    pricePerHour: c.pricePerHour,
    isActive: c.isActive,
    image: c.image,
    timeSlots: parseTimeSlots(c.timeSlots),
    address: c.address,
    googleMapsUrl: c.googleMapsUrl,
    instagramUrl: c.instagramUrl,
    bookingMode: c.bookingMode,
    slotDurationMinutes: c.slotDurationMinutes,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

type BookingRow = DbBooking & {
  court: DbCourt;
  user: DbUser;
  opponent?: DbUser | null;
};

export function serializeBooking(b: BookingRow): Booking {
  return {
    id: b.id,
    courtId: b.courtId,
    userId: b.userId,
    opponentId: b.opponentId,
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    status: b.status as BookingStatus,
    totalPrice: b.totalPrice,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
    court: serializeCourt(b.court),
    customerName: b.user.name,
    customerEmail: b.user.email,
    customerPhone: b.user.phone,
    opponentName: b.opponent?.name ?? null,
  };
}
