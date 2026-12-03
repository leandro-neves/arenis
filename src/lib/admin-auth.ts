import { NextRequest } from "next/server";
import { db } from "@/lib/db";

/** Validates the admin PIN sent in the x-admin-pin header against Settings */
export async function isAdminRequest(req: NextRequest): Promise<boolean> {
  const pin = req.headers.get("x-admin-pin");
  if (!pin) return false;
  const settings = await db.settings.findUnique({ where: { id: "main" } });
  if (!settings) return false;
  return pin === settings.adminPin;
}
