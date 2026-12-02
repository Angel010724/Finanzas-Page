import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
  },
  goal: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import { convert } from "@/lib/currency";
import { getDashboardMetrics } from "@/services/dashboard";

function makeTx(overrides: {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  date: Date;
  currency?: string;
  description?: string | null;
}) {
  return {
    id: overrides.id,
    userId: "user-1",
    type: overrides.type,
    amount: overrides.amount,
    category: overrides.category,
    description: overrides.description ?? null,
    date: overrides.date,
    recurring: false,
    recurringFrequency: null,
    receiptUrl: null,
    currency: overrides.currency ?? "USD",
    createdAt: overrides.date,
    updatedAt: overrides.date,
  };
}

describe("dashboard service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries transactions in a single 6-month range query and converts currencies to preferredCurrency", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "EUR" });
    prismaMock.goal.findMany.mockResolvedValue([
      {
        id: "g-1",
        userId: "user-1",
        name: "Emergencia",
        savedAmount: 1500,
        targetAmount: 5000,
        createdAt: new Date(2026, 2, 1),
      },
    ]);

    const txs = [
      // Current month: March 2026
      makeTx({
        id: "t-1",
        type: "income",
        amount: 1000, // 1000 USD -> 920 EUR
        category: "ingreso",
        date: new Date(2026, 2, 20),
        currency: "USD",
      }),
      makeTx({
        id: "t-2",
        type: "expense",
        amount: 184, // 184 EUR -> 184 EUR
        category: "comida",
        date: new Date(2026, 2, 18),
        currency: "EUR",
      }),
      makeTx({
        id: "t-3",
        type: "expense",
        amount: 1715, // 1715 MXN -> 100 USD -> 92 EUR
        category: "transporte",
        date: new Date(2026, 2, 10),
        currency: "MXN",
      }),
      // Previous month: February 2026
      makeTx({
        id: "t-4",
        type: "expense",
        amount: 200, // 200 USD -> 184 EUR
        category: "vivienda",
        date: new Date(2026, 1, 15),
        currency: "USD",
      }),
      // 5 months ago: October 2025
      makeTx({
        id: "t-5",
        type: "income",
        amount: 500, // 500 USD -> 460 EUR
        category: "ingreso",
        date: new Date(2025, 9, 12),
        currency: "USD",
      }),
    ];

    prismaMock.transaction.findMany.mockResolvedValue(txs);

    const result = await getDashboardMetrics("user-1", 3, 2026);

    // Must avoid N+1 monthly queries — exactly 1 transaction.findMany call
    expect(prismaMock.transaction.findMany).toHaveBeenCalledTimes(1);

    const expectedIncome = convert(1000, "USD", "EUR");
    const expectedExpenses = convert(184, "EUR", "EUR") + convert(1715, "MXN", "EUR");
    const expectedPrevExpenses = convert(200, "USD", "EUR");

    expect(result.income).toBeCloseTo(expectedIncome, 5);
    expect(result.expenses).toBeCloseTo(expectedExpenses, 5);
    expect(result.balance).toBeCloseTo(expectedIncome - expectedExpenses, 5);
    expect(result.previousMonthExpenses).toBeCloseTo(expectedPrevExpenses, 5);

    expect(result.monthlyTrend).toHaveLength(6);
    expect(result.monthlyTrend[0].income).toBeCloseTo(convert(500, "USD", "EUR"), 5);
    expect(result.monthlyTrend[4].expenses).toBeCloseTo(expectedPrevExpenses, 5);
    expect(result.monthlyTrend[5].income).toBeCloseTo(expectedIncome, 5);
    expect(result.monthlyTrend[5].expenses).toBeCloseTo(expectedExpenses, 5);

    expect(result.categoryBreakdown).toEqual([
      { category: "comida", amount: 184, percentage: 67 },
      { category: "transporte", amount: convert(1715, "MXN", "EUR"), percentage: 33 },
    ]);

    expect(result.recentTransactions).toHaveLength(3);
    expect(typeof result.recentTransactions[0].date).toBe("string");
    expect(result.savingsGoal).toEqual({ progress: 1500, target: 5000 });
  });

  it("caps recentTransactions to 5 items and handles empty goals with USD fallback", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.goal.findMany.mockResolvedValue([]);

    const sevenCurrentMonthTxs = Array.from({ length: 7 }, (_, idx) =>
      makeTx({
        id: `tx-${idx}`,
        type: "expense",
        amount: 10,
        category: "comida",
        date: new Date(2026, 4, 20 - idx),
        currency: "USD",
      })
    );
    prismaMock.transaction.findMany.mockResolvedValue(sevenCurrentMonthTxs);

    const result = await getDashboardMetrics("user-1", 5, 2026);

    expect(result.expenses).toBe(70);
    expect(result.income).toBe(0);
    expect(result.recentTransactions).toHaveLength(5);
    expect(result.savingsGoal).toBeNull();
  });
});
