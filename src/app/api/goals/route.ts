import { NextResponse } from "next/server";
import { z } from "zod";
import { createGoalSchema } from "@/lib/validations";
import {
  createGoal,
  getAuthenticatedUserId,
  listGoals,
} from "@/services";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const goals = await listGoals(userId);
  return NextResponse.json(goals);
}

export async function POST(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createGoalSchema.parse(body);
    const goal = await createGoal(userId, data);
    return NextResponse.json(goal, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ message: "Error al crear meta" }, { status: 500 });
  }
}
