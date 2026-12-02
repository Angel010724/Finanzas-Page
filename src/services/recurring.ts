import { convert } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { getUserPreferredCurrency } from "./settings";

export function getMonthlyFrequencyMultiplier(frequency: string | null | undefined): number {
  switch (frequency) {
    case "weekly":
      return 4;
    case "biweekly":
      return 2;
    case "yearly":
      return 1 / 12;
    case "monthly":
    default:
      return 1;
  }
}

export function getDueDatesForMonth(
  templateDate: Date,
  frequency: string | null | undefined,
  year: number,
  monthIndex: number
): Date[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const templateDay = Math.max(1, templateDate.getDate());

  switch (frequency) {
    case "yearly": {
      if (templateDate.getMonth() !== monthIndex) {
        return [];
      }
      return [new Date(year, monthIndex, Math.min(templateDay, daysInMonth))];
    }
    case "biweekly": {
      const firstDay = ((templateDay - 1) % 15) + 1;
      const secondDay = Math.min(firstDay + 15, daysInMonth);
      return [
        new Date(year, monthIndex, firstDay),
        new Date(year, monthIndex, secondDay),
      ];
    }
    case "weekly": {
      const firstDay = ((templateDay - 1) % 7) + 1;
      const dates: Date[] = [];
      for (let day = firstDay; day <= daysInMonth; day += 7) {
        dates.push(new Date(year, monthIndex, day));
      }
      return dates;
    }
    case "monthly":
    default: {
      return [new Date(year, monthIndex, Math.min(templateDay, daysInMonth))];
    }
  }
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export async function getRecurringSummary(userId: string) {
  const [preferredCurrency, transactions] = await Promise.all([
    getUserPreferredCurrency(userId),
    prisma.transaction.findMany({
      where: { userId, recurring: true },
      orderBy: { category: "asc" },
    }),
  ]);

  let totalMonthlyExpense = 0;
  let totalMonthlyIncome = 0;

  for (const tx of transactions) {
    const converted = convert(tx.amount, tx.currency || "USD", preferredCurrency);
    const monthlyEquivalent = converted * getMonthlyFrequencyMultiplier(tx.recurringFrequency);

    if (tx.type === "expense") {
      totalMonthlyExpense += monthlyEquivalent;
    } else if (tx.type === "income") {
      totalMonthlyIncome += monthlyEquivalent;
    }
  }

  return {
    transactions: transactions.map((t) => ({
      ...t,
      date: t.date.toISOString(),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    })),
    totalMonthlyExpense,
    totalMonthlyIncome,
    count: transactions.length,
  };
}

export async function generateRecurringTransactions(userId: string, now: Date = new Date()) {
  const month = now.getMonth();
  const year = now.getFullYear();
  const startOfMonth = new Date(year, month, 1);
  const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

  const templates = await prisma.transaction.findMany({
    where: { userId, recurring: true },
  });

  if (templates.length === 0) {
    return { message: "No hay recurrentes para generar", generated: 0 };
  }

  const existing = await prisma.transaction.findMany({
    where: { userId, date: { gte: startOfMonth, lte: endOfMonth } },
  });

  let generated = 0;

  for (const template of templates) {
    const dueDates = getDueDatesForMonth(
      new Date(template.date),
      template.recurringFrequency,
      year,
      month
    );

    if (dueDates.length === 0) {
      continue;
    }

    const autoDescription = template.description
      ? `${template.description} (auto)`
      : "Recurrente (auto)";

    const matchingExisting = existing.filter(
      (e) =>
        !e.recurring &&
        e.category === template.category &&
        e.amount === template.amount &&
        e.type === template.type &&
        e.currency === template.currency &&
        (e.description === autoDescription || e.description === template.description)
    );

    if (matchingExisting.length >= dueDates.length) {
      continue;
    }

    let currentCount = matchingExisting.length;

    for (const dueDate of dueDates) {
      if (currentCount >= dueDates.length) {
        break;
      }

      const alreadyOnDay =
        dueDates.length === 1
          ? matchingExisting.length > 0
          : matchingExisting.some((e) => isSameCalendarDay(new Date(e.date), dueDate));

      if (!alreadyOnDay) {
        const created = await prisma.transaction.create({
          data: {
            userId,
            type: template.type,
            amount: template.amount,
            category: template.category,
            description: autoDescription,
            date: dueDate,
            recurring: false,
            currency: template.currency || "USD",
          },
        });
        existing.push(created);
        matchingExisting.push(created);
        currentCount++;
        generated++;
      }
    }
  }

  return {
    message: `Se generaron ${generated} transacciones`,
    generated,
  };
}
