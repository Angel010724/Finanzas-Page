import { NextResponse } from "next/server";
import { z } from "zod";
import { updateSettingsSchema } from "@/lib/validations";
import {
  getAuthenticatedUserId,
  getUserSettings,
  updateUserSettings,
} from "@/services";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const settings = await getUserSettings(userId);
  return NextResponse.json(settings);
}

export async function PUT(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = updateSettingsSchema.parse(body);
    const result = await updateUserSettings(userId, data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ message: "Error al guardar configuración" }, { status: 500 });
  }
}
