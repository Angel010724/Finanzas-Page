import { NextResponse } from "next/server";
import { z } from "zod";
import { createBudgetSchema } from "@/lib/validations";
import {
  getAuthenticatedUserId,
  getBudgetsWithSpending,
  upsertBudget,
} from "@/services";

export async function GET(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const month = parseInt(searchParams.get("month") ?? String(now.getMonth() + 1), 10);
  const year = parseInt(searchParams.get("year") ?? String(now.getFullYear()), 10);

  if (Number.isNaN(month) || month < 1 || month > 12 || Number.isNaN(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ message: "Parámetros inválidos" }, { status: 400 });
  }

  const result = await getBudgetsWithSpending(userId, month, year);
  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createBudgetSchema.parse(body);
    const budget = await upsertBudget(userId, data);
    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ message: "Error al guardar presupuesto" }, { status: 500 });
  }
}
