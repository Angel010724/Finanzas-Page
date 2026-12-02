import { NextResponse } from "next/server";
import { deleteGoalSaving, getAuthenticatedUserId } from "@/services";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; entryId: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: goalId, entryId } = await params;
  const result = await deleteGoalSaving(userId, goalId, entryId);

  if (result === "goal_not_found") {
    return NextResponse.json({ message: "Meta no encontrada" }, { status: 404 });
  }
  if (result === "entry_not_found") {
    return NextResponse.json({ message: "Entrada no encontrada" }, { status: 404 });
  }

  return NextResponse.json({ message: "Entrada eliminada" });
}
