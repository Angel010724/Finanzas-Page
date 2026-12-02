import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import {
  generateRecurringTransactions,
  getDueDatesForMonth,
  getMonthlyFrequencyMultiplier,
  getRecurringSummary,
} from "@/services/recurring";

describe("recurring service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getMonthlyFrequencyMultiplier", () => {
    it("returns proper monthly multipliers per frequency", () => {
      expect(getMonthlyFrequencyMultiplier("weekly")).toBe(4);
      expect(getMonthlyFrequencyMultiplier("biweekly")).toBe(2);
      expect(getMonthlyFrequencyMultiplier("monthly")).toBe(1);
      expect(getMonthlyFrequencyMultiplier("yearly")).toBeCloseTo(1 / 12, 6);
      expect(getMonthlyFrequencyMultiplier(null)).toBe(1);
    });
  });

  describe("getDueDatesForMonth", () => {
    it("respects monthly, biweekly, weekly, and yearly schedules", () => {
      // Monthly clamped in non-leap February (day 31 -> Feb 28)
      const monthlyFeb = getDueDatesForMonth(new Date(2026, 0, 31), "monthly", 2026, 1);
      expect(monthlyFeb).toHaveLength(1);
      expect(monthlyFeb[0].getDate()).toBe(28);

      // Biweekly -> 2 dates in month
      const biweekly = getDueDatesForMonth(new Date(2026, 0, 15), "biweekly", 2026, 1);
      expect(biweekly).toHaveLength(2);
      expect(biweekly.map((d) => d.getDate())).toEqual([15, 28]);

      // Weekly in 28-day Feb starting day 1 -> days 1, 8, 15, 22 (4 occurrences)
      const weeklyFeb = getDueDatesForMonth(new Date(2026, 0, 1), "weekly", 2026, 1);
      expect(weeklyFeb.map((d) => d.getDate())).toEqual([1, 8, 15, 22]);

      // Yearly only triggers in matching month
      const yearlyOffMonth = getDueDatesForMonth(new Date(2025, 6, 10), "yearly", 2026, 2);
      expect(yearlyOffMonth).toEqual([]);

      const yearlyDueMonth = getDueDatesForMonth(new Date(2025, 6, 10), "yearly", 2026, 6);
      expect(yearlyDueMonth).toHaveLength(1);
      expect(yearlyDueMonth[0].getDate()).toBe(10);
    });
  });

  describe("getRecurringSummary", () => {
    it("normalizes frequencies to monthly totals and converts currencies", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "USD" });
      const d = new Date(2026, 2, 1);
      prismaMock.transaction.findMany.mockResolvedValue([
        // Biweekly income: 1000 PAB * 2 = 2000 USD/month
        {
          id: "r1",
          userId: "u1",
          type: "income",
          amount: 1000,
          category: "ingreso",
          description: "Quincena",
          date: d,
          recurring: true,
          recurringFrequency: "biweekly",
          currency: "PAB",
          createdAt: d,
          updatedAt: d,
        },
        // Weekly expense: 92 EUR (= 100 USD) * 4 = 400 USD/month
        {
          id: "r2",
          userId: "u1",
          type: "expense",
          amount: 92,
          category: "comida",
          description: "Super",
          date: d,
          recurring: true,
          recurringFrequency: "weekly",
          currency: "EUR",
          createdAt: d,
          updatedAt: d,
        },
        // Yearly expense: 120 USD / 12 = 10 USD/month
        {
          id: "r3",
          userId: "u1",
          type: "expense",
          amount: 120,
          category: "servicios",
          description: "Dominio",
          date: d,
          recurring: true,
          recurringFrequency: "yearly",
          currency: "USD",
          createdAt: d,
          updatedAt: d,
        },
      ]);

      const summary = await getRecurringSummary("u1");

      expect(summary.count).toBe(3);
      expect(summary.totalMonthlyIncome).toBeCloseTo(2000, 5);
      expect(summary.totalMonthlyExpense).toBeCloseTo(410, 5);
      expect(typeof summary.transactions[0].date).toBe("string");
    });
  });

  describe("generateRecurringTransactions", () => {
    it("returns early with generated=0 when user has no recurring templates", async () => {
      prismaMock.transaction.findMany.mockResolvedValueOnce([]);
      const res = await generateRecurringTransactions("u1", new Date(2026, 1, 10));
      expect(res).toEqual({ message: "No hay recurrentes para generar", generated: 0 });
      expect(prismaMock.transaction.create).not.toHaveBeenCalled();
    });

    it("generates expected occurrences per frequency and skips non-due yearly or already generated items", async () => {
      const templates = [
        // Monthly -> 1 in Feb 2026
        {
          id: "tpl-monthly",
          userId: "u1",
          type: "expense",
          amount: 500,
          category: "vivienda",
          description: "Alquiler",
          date: new Date(2026, 0, 5),
          recurring: true,
          recurringFrequency: "monthly",
          currency: "USD",
        },
        // Biweekly -> 2 in Feb 2026 (1 already exists -> should create only 1!)
        {
          id: "tpl-biweekly",
          userId: "u1",
          type: "income",
          amount: 1000,
          category: "ingreso",
          description: "Salario",
          date: new Date(2026, 0, 1),
          recurring: true,
          recurringFrequency: "biweekly",
          currency: "USD",
        },
        // Weekly -> 4 in Feb 2026 (days 3, 10, 17, 24)
        {
          id: "tpl-weekly",
          userId: "u1",
          type: "expense",
          amount: 40,
          category: "comida",
          description: "Mercado",
          date: new Date(2026, 0, 3),
          recurring: true,
          recurringFrequency: "weekly",
          currency: "USD",
        },
        // Yearly due in July -> 0 in Feb 2026!
        {
          id: "tpl-yearly-july",
          userId: "u1",
          type: "expense",
          amount: 99,
          category: "servicios",
          description: "Seguro anual",
          date: new Date(2025, 6, 15),
          recurring: true,
          recurringFrequency: "yearly",
          currency: "USD",
        },
        // Yearly due in Feb -> 1 in Feb 2026!
        {
          id: "tpl-yearly-feb",
          userId: "u1",
          type: "expense",
          amount: 60,
          category: "servicios",
          description: "Membresía anual",
          date: new Date(2025, 1, 12),
          recurring: true,
          recurringFrequency: "yearly",
          currency: "USD",
        },
      ];

      const existingInFeb = [
        // 1st biweekly salary on Feb 1 already generated
        {
          id: "ex-1",
          userId: "u1",
          type: "income",
          amount: 1000,
          category: "ingreso",
          description: "Salario (auto)",
          date: new Date(2026, 1, 1),
          recurring: false,
          recurringFrequency: null,
          currency: "USD",
        },
      ];

      prismaMock.transaction.findMany
        .mockResolvedValueOnce(templates)
        .mockResolvedValueOnce([...existingInFeb]);

      let seq = 0;
      prismaMock.transaction.create.mockImplementation(async ({ data }) => ({
        id: `gen-${++seq}`,
        ...data,
        recurringFrequency: null,
        receiptUrl: null,
        createdAt: data.date,
        updatedAt: data.date,
      }));

      const firstRun = await generateRecurringTransactions("u1", new Date(2026, 1, 10));

      // Expected: 1 monthly + 1 missing biweekly + 4 weekly + 0 July yearly + 1 Feb yearly = 7
      expect(firstRun.generated).toBe(7);
      expect(prismaMock.transaction.create).toHaveBeenCalledTimes(7);

      // Verify idempotency: running a second time with all generated items present creates 0 duplicates
      const createdItems = prismaMock.transaction.create.mock.results.map((r) => r.value);
      const resolvedItems = await Promise.all(createdItems);

      prismaMock.transaction.findMany
        .mockResolvedValueOnce(templates)
        .mockResolvedValueOnce([...existingInFeb, ...resolvedItems]);

      prismaMock.transaction.create.mockClear();
      const secondRun = await generateRecurringTransactions("u1", new Date(2026, 1, 20));
      expect(secondRun.generated).toBe(0);
      expect(prismaMock.transaction.create).not.toHaveBeenCalled();
    });
  });
});
