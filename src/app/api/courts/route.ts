import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeed } from "@/lib/seed";
import { isAdminRequest } from "@/lib/admin-auth";
import type { Court } from "@/lib/types";

export const dynamic = "force-dynamic";

function serializeCourt(c: {
  id: string; name: string; surface: string; pricePerHour: number;
  description: string | null; features: string; active: boolean;
  createdAt: Date; updatedAt: Date;
}): Court {
  return {
    id: c.id, name: c.name, surface: c.surface, pricePerHour: c.pricePerHour,
    description: c.description, features: JSON.parse(c.features || "[]"),
    active: c.active, createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString(),
  };
}

export async function GET(req: NextRequest) {
  await ensureSeed();
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  let where: { active?: boolean } = {};
  if (includeAll) {
    if (!(await isAdminRequest(req))) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    where = {};
  } else {
    where = { active: true };
  }
  const courts = await db.court.findMany({ where, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ courts: courts.map(serializeCourt) });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const body = await req.json();
  const { name, surface, pricePerHour, description, features } = body;
  if (!name || !surface || pricePerHour == null) {
    return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
  }
  const court = await db.court.create({
    data: {
      name,
      surface,
      pricePerHour: Number(pricePerHour),
      description: description || null,
      features: JSON.stringify(Array.isArray(features) ? features : []),
    },
  });
  return NextResponse.json({ court: serializeCourt(court) }, { status: 201 });
}
