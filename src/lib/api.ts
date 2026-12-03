"use client";

import type { Court, Reservation, Settings, StatsResponse } from "@/lib/types";

export const qk = {
  courts: ["courts"] as const,
  adminCourts: ["courts", "admin"] as const,
  settings: ["settings"] as const,
  reservations: (params: Record<string, string | undefined>) =>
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

export async function fetchCourts(): Promise<Court[]> {
  const data = await json<{ courts: Court[] }>(await fetch("/api/courts", { cache: "no-store" }));
  return data.courts;
}

export async function fetchAdminCourts(pin: string): Promise<Court[]> {
  const data = await json<{ courts: Court[] }>(
    await fetch("/api/courts?all=1", { headers: { "x-admin-pin": pin }, cache: "no-store" })
  );
  return data.courts;
}

export async function fetchReservations(params: {
  courtId?: string;
  date?: string;
  email?: string;
  ids?: string;
  status?: "confirmed" | "all";
}): Promise<Reservation[]> {
  const qs = new URLSearchParams();
  if (params.courtId) qs.set("courtId", params.courtId);
  if (params.date) qs.set("date", params.date);
  if (params.email) qs.set("email", params.email);
  if (params.ids) qs.set("ids", params.ids);
  if (params.status) qs.set("status", params.status);
  const data = await json<{ reservations: Reservation[] }>(
    await fetch(`/api/reservations?${qs.toString()}`, { cache: "no-store" })
  );
  return data.reservations;
}

export async function createReservation(input: {
  courtId: string;
  date: string;
  slots: string[];
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  notes?: string;
}): Promise<Reservation> {
  const data = await json<{ reservation: Reservation }>(
    await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
  );
  return data.reservation;
}

export async function updateReservationStatus(id: string, status: string, pin?: string): Promise<Reservation> {
  const data = await json<{ reservation: Reservation }>(
    await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(pin ? { "x-admin-pin": pin } : {}) },
      body: JSON.stringify({ status }),
    })
  );
  return data.reservation;
}

export async function deleteReservation(id: string, pin: string): Promise<void> {
  await json<{ ok: boolean }>(
    await fetch(`/api/reservations/${id}`, {
      method: "DELETE",
      headers: { "x-admin-pin": pin },
    })
  );
}

export async function fetchSettings(): Promise<Settings> {
  const data = await json<{ settings: Settings }>(await fetch("/api/settings", { cache: "no-store" }));
  return data.settings;
}

export async function saveSettings(pin: string, settings: Partial<Settings> & { adminPin?: string }): Promise<Settings> {
  const data = await json<{ settings: Settings }>(
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin },
      body: JSON.stringify(settings),
    })
  );
  return data.settings;
}

export async function fetchStats(pin: string): Promise<StatsResponse> {
  return json<StatsResponse>(
    await fetch("/api/stats", { headers: { "x-admin-pin": pin }, cache: "no-store" })
  );
}

export async function createCourt(
  pin: string,
  court: { name: string; surface: string; pricePerHour: number; description?: string; features?: string[] }
): Promise<Court> {
  const data = await json<{ court: Court }>(
    await fetch("/api/courts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin },
      body: JSON.stringify(court),
    })
  );
  return data.court;
}

export async function updateCourt(
  pin: string,
  id: string,
  court: Partial<{ name: string; surface: string; pricePerHour: number; description: string; features: string[]; active: boolean }>
): Promise<Court> {
  const data = await json<{ court: Court }>(
    await fetch(`/api/courts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin },
      body: JSON.stringify(court),
    })
  );
  return data.court;
}

export async function deleteCourt(pin: string, id: string): Promise<void> {
  await json<{ ok: boolean }>(
    await fetch(`/api/courts/${id}`, {
      method: "DELETE",
      headers: { "x-admin-pin": pin },
    })
  );
}

export async function verifyPin(pin: string): Promise<boolean> {
  // Uses the courts?all=1 endpoint as a PIN check
  try {
    await fetchAdminCourts(pin);
    return true;
  } catch {
    return false;
  }
}
