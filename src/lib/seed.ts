import { db } from "@/lib/db";

// Deterministic pseudo-random generator so demo data is stable
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const DEMO_CUSTOMERS = [
  { name: "Ana Souza", email: "ana.souza@exemplo.com", phone: "(11) 98888-1010" },
  { name: "Bruno Lima", email: "bruno.lima@exemplo.com", phone: "(11) 98888-2020" },
  { name: "Carla Mendes", email: "carla.mendes@exemplo.com", phone: "(11) 98888-3030" },
  { name: "Diego Alves", email: "diego.alves@exemplo.com", phone: "(11) 98888-4040" },
  { name: "Elisa Rocha", email: "elisa.rocha@exemplo.com", phone: "(11) 98888-5050" },
  { name: "Felipe Torres", email: "felipe.torres@exemplo.com", phone: "(11) 98888-6060" },
];

const DEMO_COURTS = [
  {
    name: "Quadra Central",
    surface: "clay",
    pricePerHour: 90,
    description: "Quadra principal de saibro, iluminação LED e arquibancada coberta.",
    features: JSON.stringify(["Iluminação LED", "Arquibancada", "Vestiário", "Chuveiros"]),
  },
  {
    name: "Quadra Rápida 2",
    surface: "hard",
    pricePerHour: 70,
    description: "Piso rápido de última geração, ideal para treinos intensos.",
    features: JSON.stringify(["Iluminação LED", "Vestiário", "Bebidas inclusas"]),
  },
  {
    name: "Quadra de Grama",
    surface: "grass",
    pricePerHour: 120,
    description: "Experiência clássica em grama natural, manutenção semanal.",
    features: JSON.stringify(["Grama natural", "Vestiário", "Estacionamento"]),
  },
  {
    name: "Quadra Coberta",
    surface: "indoor",
    pricePerHour: 100,
    description: "Coberta e climatizada, jogue em qualquer clima.",
    features: JSON.stringify(["Coberta", "Climatizada", "Vestiário", "Estacionamento"]),
  },
];

function dateKeyFromOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Seeds the database with demo data if empty. Idempotent. */
export async function ensureSeed(): Promise<void> {
  const settings = await db.settings.findUnique({ where: { id: "main" } });
  if (!settings) {
    await db.settings.create({ data: { id: "main" } });
  }

  const courtCount = await db.court.count();
  if (courtCount > 0) return;

  const courts = await Promise.all(DEMO_COURTS.map((c) => db.court.create({ data: c })));

  const reservations: {
    courtId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    date: string;
    startTime: string;
    endTime: string;
    status: string;
    totalPrice: number;
  }[] = [];

  // Past 13 days (history for the dashboard chart)
  for (let dayOffset = -13; dayOffset <= 0; dayOffset++) {
    const dateKey = dateKeyFromOffset(dayOffset);
    const rand = seededRandom(1000 + dayOffset * 7);
    const bookingsToday = 3 + Math.floor(rand() * 4); // 3-6 bookings/day
    const usedRanges: { courtId: string; start: number; end: number }[] = [];
    for (let i = 0; i < bookingsToday; i++) {
      const court = courts[Math.floor(rand() * courts.length)];
      const startHour = 7 + Math.floor(rand() * 13); // 07:00 - 19:00
      const duration = rand() > 0.75 ? 2 : 1;
      const start = startHour;
      const end = startHour + duration;
      // avoid overlapping demo entries on the same court
      if (usedRanges.some((r) => r.courtId === court.id && r.start < end && start < r.end)) continue;
      usedRanges.push({ courtId: court.id, start, end });
      const customer = DEMO_CUSTOMERS[Math.floor(rand() * DEMO_CUSTOMERS.length)];
      reservations.push({
        courtId: court.id,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        date: dateKey,
        startTime: `${String(start).padStart(2, "0")}:00`,
        endTime: `${String(end).padStart(2, "0")}:00`,
        status: "confirmed",
        totalPrice: court.pricePerHour * duration,
      });
    }
  }

  // Tomorrow: a few bookings leaving plenty of availability
  const tomorrow = dateKeyFromOffset(1);
  const randT = seededRandom(4242);
  for (let i = 0; i < 4; i++) {
    const court = courts[Math.floor(randT() * courts.length)];
    const startHour = 8 + Math.floor(randT() * 10);
    const customer = DEMO_CUSTOMERS[Math.floor(randT() * DEMO_CUSTOMERS.length)];
    reservations.push({
      courtId: court.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      date: tomorrow,
      startTime: `${String(startHour).padStart(2, "0")}:00`,
      endTime: `${String(startHour + 1).padStart(2, "0")}:00`,
      status: "confirmed",
      totalPrice: court.pricePerHour,
    });
  }

  await db.reservation.createMany({ data: reservations });
}

/** Wipes demo data and re-seeds (admin "reset demo" action) */
export async function resetDemoData(): Promise<void> {
  await db.reservation.deleteMany();
  await db.court.deleteMany();
  await ensureSeed();
}
