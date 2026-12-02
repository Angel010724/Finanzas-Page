import { NextResponse } from "next/server";
import { getAuthenticatedUserId, getDashboardMetrics } from "@/services";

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

  const metrics = await getDashboardMetrics(userId, month, year);
  return NextResponse.json(metrics);
}
