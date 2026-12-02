import { convert } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { getUserPreferredCurrency } from "./settings";

const MONTH_NAMES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
] as const;

export async function getMonthlyReport(userId: string, month: number, year: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);
  const prevStart = new Date(year, month - 2, 1);

  // Single range query covering both previous and current month
  const [preferredCurrency, transactionsInWindow] = await Promise.all([
    getUserPreferredCurrency(userId),
    prisma.transaction.findMany({
      where: { userId, date: { gte: prevStart, lt: endDate } },
      orderBy: { date: "asc" },
    }),
  ]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyMap = new Map<number, { income: number; expenses: number }>();
  for (let d = 1; d <= daysInMonth; d++) {
    dailyMap.set(d, { income: 0, expenses: 0 });
  }

  const catMap: Record<string, number> = {};
  let totalIncome = 0;
  let totalExpenses = 0;
  let prevIncome = 0;
  let prevExpenses = 0;
  let transactionCount = 0;

  for (const tx of transactionsInWindow) {
    const txDate = new Date(tx.date);
    const convertedAmount = convert(tx.amount, tx.currency || "USD", preferredCurrency);

    if (txDate < startDate) {
      if (tx.type === "income") {
        prevIncome += convertedAmount;
      } else if (tx.type === "expense") {
        prevExpenses += convertedAmount;
      }
    } else {
      transactionCount++;
      const dayBucket = dailyMap.get(txDate.getDate());
      if (tx.type === "income") {
        totalIncome += convertedAmount;
        if (dayBucket) dayBucket.income += convertedAmount;
      } else if (tx.type === "expense") {
        totalExpenses += convertedAmount;
        if (dayBucket) dayBucket.expenses += convertedAmount;
        catMap[tx.category] = (catMap[tx.category] ?? 0) + convertedAmount;
      }
    }
  }

  const daily = Array.from({ length: daysInMonth }, (_, idx) => {
    const dayNum = idx + 1;
    const bucket = dailyMap.get(dayNum) ?? { income: 0, expenses: 0 };
    return {
      day: String(dayNum),
      income: bucket.income,
      expenses: bucket.expenses,
    };
  });

  const categories = Object.entries(catMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    daily,
    categories,
    totalIncome,
    totalExpenses,
    prevIncome,
    prevExpenses,
    transactionCount,
  };
}

export async function getYearlyReport(userId: string, year: number) {
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year + 1, 0, 1);

  const [preferredCurrency, transactions] = await Promise.all([
    getUserPreferredCurrency(userId),
    prisma.transaction.findMany({
      where: { userId, date: { gte: startDate, lt: endDate } },
    }),
  ]);

  const monthBuckets = Array.from({ length: 12 }, () => ({ income: 0, expenses: 0 }));
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const tx of transactions) {
    const monthIdx = new Date(tx.date).getMonth();
    const convertedAmount = convert(tx.amount, tx.currency || "USD", preferredCurrency);
    const bucket = monthBuckets[monthIdx];
    if (!bucket) continue;

    if (tx.type === "income") {
      bucket.income += convertedAmount;
      totalIncome += convertedAmount;
    } else if (tx.type === "expense") {
      bucket.expenses += convertedAmount;
      totalExpenses += convertedAmount;
    }
  }

  const monthly: { month: string; income: number; expenses: number }[] = [];
  let bestMonth: { month: string; balance: number } | null = null;
  let worstMonth: { month: string; balance: number } | null = null;
  let monthsWithData = 0;

  for (let m = 0; m < 12; m++) {
    const { income, expenses } = monthBuckets[m];
    const label = MONTH_NAMES[m];
    monthly.push({ month: label, income, expenses });

    if (income > 0 || expenses > 0) {
      monthsWithData++;
      const balance = income - expenses;
      if (!bestMonth || balance > bestMonth.balance) {
        bestMonth = { month: label, balance };
      }
      if (!worstMonth || balance < worstMonth.balance) {
        worstMonth = { month: label, balance };
      }
    }
  }

  return {
    monthly,
    totalIncome,
    totalExpenses,
    avgMonthlyExpense: monthsWithData > 0 ? Math.round(totalExpenses / monthsWithData) : 0,
    avgMonthlyIncome: monthsWithData > 0 ? Math.round(totalIncome / monthsWithData) : 0,
    bestMonth,
    worstMonth,
  };
}
