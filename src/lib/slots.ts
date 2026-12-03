// Time slot utilities shared between client and server

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Generate all slot start times between open and close */
export function generateSlots(openTime: string, closeTime: string, slotMinutes: number): string[] {
  const slots: string[] = [];
  const start = timeToMinutes(openTime);
  const end = timeToMinutes(closeTime);
  for (let t = start; t + slotMinutes <= end; t += slotMinutes) {
    slots.push(minutesToTime(t));
  }
  return slots;
}

/** Check if two time ranges overlap [aStart,aEnd) vs [bStart,bEnd) */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return timeToMinutes(aStart) < timeToMinutes(bEnd) && timeToMinutes(bStart) < timeToMinutes(aEnd);
}

/** Sort a list of selected slot start times and verify they are consecutive */
export function slotsAreConsecutive(slots: string[], slotMinutes: number): boolean {
  if (slots.length <= 1) return true;
  const sorted = [...slots].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
  for (let i = 1; i < sorted.length; i++) {
    const prev = timeToMinutes(sorted[i - 1]);
    const cur = timeToMinutes(sorted[i]);
    if (cur - prev !== slotMinutes) return false;
  }
  return true;
}

export function slotsToRange(slots: string[], slotMinutes: number): { startTime: string; endTime: string } {
  const sorted = [...slots].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
  const startTime = sorted[0];
  const endTime = minutesToTime(timeToMinutes(sorted[sorted.length - 1]) + slotMinutes);
  return { startTime, endTime };
}

/** Is a slot already past for a given date on the device clock? */
export function isSlotPast(date: string, startTime: string): boolean {
  const now = new Date();
  const todayStr = formatDateKey(now);
  if (date < todayStr) return true;
  if (date > todayStr) return false;
  return timeToMinutes(startTime) <= now.getHours() * 60 + now.getMinutes();
}

/** Format a Date to YYYY-MM-DD using local time */
export function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateKey(dt);
}

export const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const MONTH_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatLongDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${WEEKDAY_SHORT[d.getDay()]}, ${d.getDate()} de ${MONTH_SHORT[d.getMonth()]}`;
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// ===== Regras do banco real (RGTA) =====

/** Chaves de dia da semana usadas em courts.timeSlots (inglês, minúsculas) */
export const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export function weekdayKeyOf(dateKey: string): string {
  return WEEKDAY_KEYS[parseDateKey(dateKey).getDay()];
}

/** Duração do slot da quadra: slotDurationMinutes ou 90 min (padrão observado no banco) */
export function courtSlotMinutes(court: { slotDurationMinutes: number | null }): number {
  return court.slotDurationMinutes ?? 90;
}

/**
 * Horários de início permitidos para a quadra na data.
 * timeSlots define a agenda por dia da semana; quando null, usa grade padrão 07:00–21:00.
 */
export function allowedSlotsForDate(
  court: { timeSlots: Record<string, string[]> | null; slotDurationMinutes: number | null },
  dateKey: string
): string[] {
  const minutes = courtSlotMinutes(court);
  if (court.timeSlots) {
    const list = court.timeSlots[weekdayKeyOf(dateKey)];
    if (Array.isArray(list)) {
      return [...list].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
    }
    return [];
  }
  return generateSlots("07:00", "21:00", minutes);
}
