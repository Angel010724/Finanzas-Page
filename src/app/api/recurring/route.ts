import { NextResponse } from "next/server";
import {
  generateRecurringTransactions,
  getAuthenticatedUserId,
  getRecurringSummary,
} from "@/services";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const summary = await getRecurringSummary(userId);
  return NextResponse.json(summary);
}

export async function POST() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const result = await generateRecurringTransactions(userId);
  return NextResponse.json(result);
}
