import { NextResponse } from "next/server";
import { getAuthenticatedUserId, listGoalSavings } from "@/services";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const savings = await listGoalSavings(userId, id);

  if (!savings) {
    return NextResponse.json({ message: "No encontrada" }, { status: 404 });
  }

  return NextResponse.json(savings);
}
