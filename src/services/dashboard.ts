import { convert } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { getUserPreferredCurrency } from "./settings";

export async function getDashboardMetrics(userId: string, month: number, year: number) {
  const trendMonths = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(year, month - 1 - i, 1);
    return {
      month: d.getMonth() + 1,
      year: d.getFullYear(),
      label: d.toLocaleDateString("es", { month: "short" }),
    };
  }).reverse();

  const rangeStart = new Date(year, month - 6, 1);
  const rangeEnd = new Date(year, month, 0, 23, 59, 59, 999);
  const currentStart = new Date(year, month - 1, 1);
  const currentEnd = new Date(year, month, 0, 23, 59, 59, 999);
  const prevStart = new Date(year, month - 2, 1);
  const prevEnd = new Date(year, month - 1, 0, 23, 59, 59, 999);

  // Single range query for the entire 6-month window + parallel user currency & top goal lookup
  const [preferredCurrency, allTransactions, goals] = await Promise.all([
    getUserPreferredCurrency(userId),
    prisma.transaction.findMany({
      where: { userId, date: { gte: rangeStart, lte: rangeEnd } },
      orderBy: { date: "desc" },
    }),
    prisma.goal.findMany({
      where: { userId },
      take: 1,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const trendBuckets = new Map<string, { income: number; expenses: number }>();
  for (const tm of trendMonths) {
    trendBuckets.set(`${tm.year}-${tm.month}`, { income: 0, expenses: 0 });
  }

  let income = 0;
  let expenses = 0;
  let previousMonthExpenses = 0;
  const expensesByCategory: Record<string, number> = {};
  const currentMonthTransactions: typeof allTransactions = [];

  for (const tx of allTransactions) {
    const txDate = new Date(tx.date);
    const convertedAmount = convert(tx.amount, tx.currency || "USD", preferredCurrency);
    const bucketKey = `${txDate.getFullYear()}-${txDate.getMonth() + 1}`;
    const bucket = trendBuckets.get(bucketKey);

    if (bucket) {
      if (tx.type === "income") {
        bucket.income += convertedAmount;
      } else if (tx.type === "expense") {
        bucket.expenses += convertedAmount;
      }
    }

    if (txDate >= currentStart && txDate <= currentEnd) {
      currentMonthTransactions.push(tx);
      if (tx.type === "income") {
        income += convertedAmount;
      } else if (tx.type === "expense") {
        expenses += convertedAmount;
        expensesByCategory[tx.category] = (expensesByCategory[tx.category] ?? 0) + convertedAmount;
      }
    } else if (txDate >= prevStart && txDate <= prevEnd && tx.type === "expense") {
      previousMonthExpenses += convertedAmount;
    }
  }

  const monthlyTrend = trendMonths.map(({ month: m, year: y, label }) => {
    const bucket = trendBuckets.get(`${y}-${m}`) ?? { income: 0, expenses: 0 };
    return {
      month: label,
      income: bucket.income,
      expenses: bucket.expenses,
    };
  });

  const categoryBreakdown = Object.entries(expensesByCategory)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: expenses > 0 ? Math.round((amount / expenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const topGoal = goals[0];
  const recentTransactions = currentMonthTransactions.slice(0, 5).map((t) => ({
    ...t,
    date: t.date.toISOString(),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  return {
    income,
    expenses,
    balance: income - expenses,
    previousMonthExpenses,
    monthlyTrend,
    categoryBreakdown,
    recentTransactions,
    savingsGoal: topGoal ? { progress: topGoal.savedAmount, target: topGoal.targetAmount } : null,
  };
}
