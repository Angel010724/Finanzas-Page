import { convert } from "@/lib/currency";
import { prisma } from "@/lib/db";
import type { CreateBudgetInput, UpdateBudgetInput } from "@/lib/validations/budget";
import { getUserPreferredCurrency } from "./settings";

export async function getBudgetsWithSpending(userId: string, month: number, year: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const [preferredCurrency, budgets, transactions] = await Promise.all([
    getUserPreferredCurrency(userId),
    prisma.budget.findMany({
      where: { userId, month, year },
      orderBy: { category: "asc" },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        type: "expense",
        date: { gte: startDate, lt: endDate },
      },
    }),
  ]);

  const spentByCategory: Record<string, number> = {};
  for (const tx of transactions) {
    const convertedAmount = convert(tx.amount, tx.currency || "USD", preferredCurrency);
    spentByCategory[tx.category] = (spentByCategory[tx.category] ?? 0) + convertedAmount;
  }

  const budgetsWithSpent = budgets.map((b) => {
    const spent = spentByCategory[b.category] ?? 0;
    return {
      ...b,
      spent,
      percentage: b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0,
    };
  });

  const totalBudgeted = budgets.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = Object.values(spentByCategory).reduce((sum, val) => sum + val, 0);

  return {
    budgets: budgetsWithSpent,
    totalBudgeted,
    totalSpent,
  };
}

export async function upsertBudget(userId: string, data: CreateBudgetInput) {
  return prisma.budget.upsert({
    where: {
      userId_category_month_year: {
        userId,
        category: data.category,
        month: data.month,
        year: data.year,
      },
    },
    update: { amount: data.amount },
    create: { ...data, userId },
  });
}

export async function updateBudget(userId: string, id: string, data: UpdateBudgetInput) {
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) return null;

  return prisma.budget.update({
    where: { id },
    data: { amount: data.amount },
  });
}

export async function deleteBudget(userId: string, id: string): Promise<boolean> {
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) return false;

  await prisma.budget.delete({ where: { id } });
  return true;
}
