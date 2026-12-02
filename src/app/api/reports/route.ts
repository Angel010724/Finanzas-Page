import { NextResponse } from "next/server";
import {
  getAuthenticatedUserId,
  getMonthlyReport,
  getYearlyReport,
} from "@/services";

export async function GET(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const type = searchParams.get("type") ?? "monthly";
  const month = parseInt(searchParams.get("month") ?? String(now.getMonth() + 1), 10);
  const year = parseInt(searchParams.get("year") ?? String(now.getFullYear()), 10);

  if (Number.isNaN(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ message: "Año inválido" }, { status: 400 });
  }

  if (type === "monthly") {
    if (Number.isNaN(month) || month < 1 || month > 12) {
      return NextResponse.json({ message: "Mes inválido" }, { status: 400 });
    }
    const report = await getMonthlyReport(userId, month, year);
    return NextResponse.json(report);
  }

  if (type === "yearly") {
    const report = await getYearlyReport(userId, year);
    return NextResponse.json(report);
  }

  return NextResponse.json({ message: "Invalid type" }, { status: 400 });
}
