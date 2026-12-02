import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createTransactionSchema } from "@/lib/validations";
import { getAuthenticatedUserId } from "@/services";

export async function GET(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  const where: {
    userId: string;
    type?: string;
    category?: string;
    date?: { gte: Date; lte: Date };
  } = { userId };

  if (type) where.type = type;
  if (category) where.category = category;

  if (month && year) {
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    if (!Number.isNaN(m) && !Number.isNaN(y)) {
      where.date = {
        gte: new Date(y, m - 1, 1),
        lte: new Date(y, m, 0, 23, 59, 59, 999),
      };
    }
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { date: "desc" },
    take: 100,
  });

  return NextResponse.json(
    transactions.map((t) => ({
      ...t,
      date: t.date.toISOString(),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    }))
  );
}

export async function POST(req: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createTransactionSchema.parse(body);

    const transaction = await prisma.transaction.create({
      data: { ...data, userId, date: new Date(data.date) },
    });

    return NextResponse.json(
      {
        ...transaction,
        date: transaction.date.toISOString(),
        createdAt: transaction.createdAt.toISOString(),
        updatedAt: transaction.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ message: "Error al crear transacción" }, { status: 500 });
  }
}
