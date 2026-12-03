// Tipos compartilhados entre cliente e servidor — espelham o banco real (Supabase)

export type BookingStatus = "CONFIRMED" | "COMPLETED" | "CANCELLED";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: string; // PLAYER | COURT_ADMIN | ADMIN
  level: string;
  status: string;
  managedCourtId: string | null;
}

export interface Court {
  id: string;
  name: string;
  type: string; // INDOOR | OUTDOOR
  surface: string; // CLAY | HARD | GRASS | INDOOR
  pricePerHour: number;
  isActive: boolean;
  image: string | null;
  /** JSON: { sunday: ["08:30", ...], ... } — horários de início permitidos por dia da semana */
  timeSlots: Record<string, string[]> | null;
  address: string | null;
  googleMapsUrl: string | null;
  instagramUrl: string | null;
  bookingMode: string; // MATCH | INDIVIDUAL
  slotDurationMinutes: number | null; // null = 90 min (padrão do sistema)
  createdAt: string;
  updatedAt: string;
}

export interface BlockedSlot {
  /** null = dia inteiro bloqueado */
  startTime: string | null;
  reason: string | null;
}

export interface Booking {
  id: string;
  courtId: string;
  userId: string;
  opponentId: string | null;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status: BookingStatus;
  totalPrice: number;
  notes: string | null;
  createdAt: string;
  court?: Court;
  // Denormalizados da relação user — mantêm a UI simples
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  opponentName?: string | null;
}

export interface Settings {
  clubName: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  blockingOverride: boolean;
}

export interface StatsResponse {
  today: { count: number; revenue: number };
  month: { count: number; revenue: number };
  occupancyToday: number; // 0-100
  activeCourts: number;
  totalCourts: number;
  days: { date: string; count: number; revenue: number }[];
  upcoming: (Booking & { courtName: string; surface: string })[];
  topCourts: { courtId: string; courtName: string; count: number; revenue: number }[];
}

export const SURFACE_LABELS: Record<string, string> = {
  clay: "Saibro",
  hard: "Rápida",
  grass: "Grama",
  indoor: "Coberta",
};

export const SURFACE_COLORS: Record<string, { base: string; deep: string }> = {
  clay: { base: "#D97A4A", deep: "#B24E24" },
  hard: { base: "#4FA98F", deep: "#2E7A63" },
  grass: { base: "#6BB85C", deep: "#3F8A34" },
  indoor: { base: "#8B8F96", deep: "#5C6066" },
};
