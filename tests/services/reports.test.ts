import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import { convert } from "@/lib/currency";
import { getMonthlyReport, getYearlyReport } from "@/services/reports";

describe("reports service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getMonthlyReport", () => {
    it("fetches previous and current month in one query and converts multi-currency amounts", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "USD" });
      prismaMock.transaction.findMany.mockResolvedValue([
        // Previous month (January 2026)
        {
          id: "p1",
          userId: "u1",
          type: "income",
          amount: 920, // 920 EUR -> 1000 USD
          category: "ingreso",
          date: new Date(2026, 0, 15),
          currency: "EUR",
        },
        {
          id: "p2",
          userId: "u1",
          type: "expense",
          amount: 5100, // 5100 CRC -> 10 USD
          category: "comida",
          date: new Date(2026, 0, 20),
          currency: "CRC",
        },
        // Current month (February 2026 — 28 days)
        {
          id: "c1",
          userId: "u1",
          type: "income",
          amount: 1500,
          category: "ingreso",
          date: new Date(2026, 1, 1),
          currency: "PAB", // 1:1 USD
        },
        {
          id: "c2",
          userId: "u1",
          type: "expense",
          amount: 92, // 92 EUR -> 100 USD
          category: "vivienda",
          date: new Date(2026, 1, 5),
          currency: "EUR",
        },
        {
          id: "c3",
          userId: "u1",
          type: "expense",
          amount: 50,
          category: "comida",
          date: new Date(2026, 1, 5),
          currency: "USD",
        },
      ]);

      const report = await getMonthlyReport("u1", 2, 2026);

      expect(prismaMock.transaction.findMany).toHaveBeenCalledTimes(1);
      expect(report.daily).toHaveLength(28);
      expect(report.daily[0]).toEqual({ day: "1", income: 1500, expenses: 0 });
      expect(report.daily[4].expenses).toBeCloseTo(150, 5);

      expect(report.totalIncome).toBeCloseTo(1500, 5);
      expect(report.totalExpenses).toBeCloseTo(150, 5);
      expect(report.prevIncome).toBeCloseTo(convert(920, "EUR", "USD"), 5);
      expect(report.prevExpenses).toBeCloseTo(convert(5100, "CRC", "USD"), 5);
      expect(report.transactionCount).toBe(3);

      expect(report.categories).toEqual([
        { category: "vivienda", amount: convert(92, "EUR", "USD"), percentage: 67 },
        { category: "comida", amount: 50, percentage: 33 },
      ]);
    });
  });

  describe("getYearlyReport", () => {
    it("aggregates 12 months with currency conversion and identifies active best/worst months", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "USD" });
      prismaMock.transaction.findMany.mockResolvedValue([
        // Jan: +800 balance
        {
          id: "y1",
          userId: "u1",
          type: "income",
          amount: 1000,
          category: "ingreso",
          date: new Date(2026, 0, 10),
          currency: "USD",
        },
        {
          id: "y2",
          userId: "u1",
          type: "expense",
          amount: 200,
          category: "comida",
          date: new Date(2026, 0, 12),
          currency: "USD",
        },
        // Mar: -100 balance (184 EUR expense = 200 USD, 100 USD income)
        {
          id: "y3",
          userId: "u1",
          type: "income",
          amount: 100,
          category: "ingreso",
          date: new Date(2026, 2, 5),
          currency: "USD",
        },
        {
          id: "y4",
          userId: "u1",
          type: "expense",
          amount: 184,
          category: "salud",
          date: new Date(2026, 2, 18),
          currency: "EUR",
        },
      ]);

      const report = await getYearlyReport("u1", 2026);

      expect(report.monthly).toHaveLength(12);
      expect(report.totalIncome).toBeCloseTo(1100, 5);
      expect(report.totalExpenses).toBeCloseTo(400, 5);
      // 2 months with data -> avg income 550, avg expense 200
      expect(report.avgMonthlyIncome).toBe(550);
      expect(report.avgMonthlyExpense).toBe(200);
      expect(report.bestMonth).toEqual({ month: "Ene", balance: 800 });
      expect(report.worstMonth?.month).toBe("Mar");
      expect(report.worstMonth?.balance).toBeCloseTo(-100, 5);
    });

    it("returns null bestMonth and worstMonth when no transactions exist in the year", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "USD" });
      prismaMock.transaction.findMany.mockResolvedValue([]);

      const report = await getYearlyReport("u1", 2026);

      expect(report.totalIncome).toBe(0);
      expect(report.totalExpenses).toBe(0);
      expect(report.avgMonthlyIncome).toBe(0);
      expect(report.avgMonthlyExpense).toBe(0);
      expect(report.bestMonth).toBeNull();
      expect(report.worstMonth).toBeNull();
    });
  });
});
