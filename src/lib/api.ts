"use client";

import type { Booking, BlockedSlot, Court, Settings, SessionUser, StatsResponse } from "@/lib/types";

export const qk = {
  me: ["me"] as const,
  courts: ["courts"] as const,
  adminCourts: ["courts", "admin"] as const,
  settings: ["settings"] as const,
  reservations: (params: Record<string, string | boolean | undefined>) =>
    ["reservations", params] as const,
  stats: ["stats"] as const,
};

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((data as { error?: string }).error || "Erro inesperado");
  }
  return res.json() as Promise<T>;
}

// ===== Sessão (login real na tabela users) =====

export async function fetchMe(): Promise<SessionUser | null> {
  const data = await json<{ user: SessionUser | null }>(
    await fetch("/api/auth/me", { cache: "no-store" })
  );
  return data.user;
}

export async function login(username: string, password: string): Promise<SessionUser> {
  const data = await json<{ user: SessionUser }>(
    await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    })
  );
  return data.user;
}

export async function logout(): Promise<void> {
  await json<{ ok: boolean }>(await fetch("/api/auth/logout", { method: "POST" }));
}

// ===== Quadras =====

export async function fetchCourts(): Promise<Court[]> {
  const data = await json<{ courts: Court[] }>(
    await fetch("/api/courts", { cache: "no-store" })
  );
  return data.courts;
}

export async function fetchAdminCourts(): Promise<Court[]> {
  const data = await json<{ courts: Court[] }>(
    await fetch("/api/courts?all=1", { cache: "no-store" })
  );
  return data.courts;
}

export interface ReservationsResult {
  reservations: Booking[];
  blockedSlots: BlockedSlot[];
}

export async function fetchReservations(params: {
  courtId?: string;
  date?: string;
  from?: string;
  to?: string;
  mine?: boolean;
  status?: "all";
}): Promise<Booking[]> {
  const qs = new URLSearchParams();
  if (params.courtId) qs.set("courtId", params.courtId);
  if (params.date) qs.set("date", params.date);
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.mine) qs.set("mine", "1");
  if (params.status) qs.set("status", params.status);
  const data = await json<ReservationsResult>(
    await fetch(`/api/reservations?${qs.toString()}`, { cache: "no-store" })
  );
  return data.reservations;
}

export async function fetchReservationsWithBlocks(params: {
  courtId: string;
  date: string;
}): Promise<ReservationsResult> {
  const qs = new URLSearchParams({ courtId: params.courtId, date: params.date });
  return json<ReservationsResult>(
    await fetch(`/api/reservations?${qs.toString()}`, { cache: "no-store" })
  );
}

export async function createReservation(input: {
  courtId: string;
  date: string;
  slots: string[];
  notes?: string;
  opponentId?: string;
}): Promise<Booking> {
  const data = await json<{ reservation: Booking }>(
    await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
  );
  return data.reservation;
}

export async function updateReservationStatus(id: string, status: string): Promise<Booking | { ok: true; cancelled: true }> {
  const data = await json<{ reservation?: Booking; ok?: boolean; cancelled?: boolean }>(
    await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
  );
  return data.reservation ?? { ok: true, cancelled: true };
}

export async function deleteReservation(id: string): Promise<void> {
  await json<{ ok: boolean }>(
    await fetch(`/api/reservations/${id}`, { method: "DELETE" })
  );
}

// ===== Configurações / Estatísticas =====

export async function fetchSettings(): Promise<Settings> {
  const data = await json<{ settings: Settings }>(
    await fetch("/api/settings", { cache: "no-store" })
  );
  return data.settings;
}

export async function saveSettings(settings: { blockingOverride?: boolean }): Promise<Settings> {
  const data = await json<{ settings: Settings }>(
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    })
  );
  return data.settings;
}

export async function fetchStats(): Promise<StatsResponse> {
  return json<StatsResponse>(await fetch("/api/stats", { cache: "no-store" }));
}

// ===== Administração de quadras =====

export async function createCourt(
  court: {
    name: string;
    surface: string;
    pricePerHour: number;
    type?: string;
    timeSlots?: Record<string, string[]> | null;
    bookingMode?: string;
    slotDurationMinutes?: number | null;
    address?: string;
  }
): Promise<Court> {
  const data = await json<{ court: Court }>(
    await fetch("/api/courts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(court),
    })
  );
  return data.court;
}

export async function updateCourt(
  id: string,
  court: Partial<{
    name: string;
    surface: string;
    pricePerHour: number;
    type: string;
    timeSlots: Record<string, string[]> | null;
    bookingMode: string;
    slotDurationMinutes: number | null;
    address: string;
    googleMapsUrl: string;
    instagramUrl: string;
    isActive: boolean;
  }>
): Promise<Court> {
  const data = await json<{ court: Court }>(
    await fetch(`/api/courts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(court),
    })
  );
  return data.court;
}

export async function deleteCourt(id: string): Promise<void> {
  await json<{ ok: boolean }>(
    await fetch(`/api/courts/${id}`, { method: "DELETE" })
  );
}
