// Shared types between client and server

export type Surface = "clay" | "hard" | "grass" | "indoor";

export interface Court {
  id: string;
  name: string;
  surface: string;
  pricePerHour: number;
  description: string | null;
  features: string[]; // parsed from JSON
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Reservation {
  id: string;
  courtId: string;
  court?: Court;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  status: "confirmed" | "cancelled";
  totalPrice: number;
  notes: string | null;
  createdAt: string;
}

export interface Settings {
  clubName: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
}

export interface StatsResponse {
  today: { count: number; revenue: number };
  month: { count: number; revenue: number };
  occupancyToday: number; // 0-100
  activeCourts: number;
  totalCourts: number;
  days: { date: string; count: number; revenue: number }[];
  upcoming: (Reservation & { courtName: string; surface: string })[];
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

export interface Profile {
  name: string;
  email: string;
  phone: string;
}
