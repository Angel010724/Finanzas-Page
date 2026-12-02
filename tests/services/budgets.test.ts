import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  budget: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import {
  deleteBudget,
  getBudgetsWithSpending,
  updateBudget,
  upsertBudget,
} from "@/services/budgets";

describe("budgets service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes category spending converted into user's preferredCurrency", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ preferredCurrency: "USD" });
    prismaMock.budget.findMany.mockResolvedValue([
      { id: "b1", userId: "u1", category: "comida", amount: 400, month: 3, year: 2026 },
      { id: "b2", userId: "u1", category: "transporte", amount: 200, month: 3, year: 2026 },
    ]);
    prismaMock.transaction.findMany.mockResolvedValue([
      // 92 EUR -> 100 USD
      {
        id: "t1",
        userId: "u1",
        type: "expense",
        category: "comida",
        amount: 92,
        currency: "EUR",
        date: new Date(2026, 2, 5),
      },
      // 100 USD
      {
        id: "t2",
        userId: "u1",
        type: "expense",
        category: "comida",
        amount: 100,
        currency: "USD",
        date: new Date(2026, 2, 12),
      },
      // Unbudgeted category: 39500 COP -> 10 USD
      {
        id: "t3",
        userId: "u1",
        type: "expense",
        category: "otros",
        amount: 39500,
        currency: "COP",
        date: new Date(2026, 2, 18),
      },
    ]);

    const result = await getBudgetsWithSpending("u1", 3, 2026);

    expect(result.totalBudgeted).toBe(600);
    expect(result.totalSpent).toBeCloseTo(210, 5);
    expect(result.budgets[0].spent).toBeCloseTo(200, 5);
    expect(result.budgets[0].percentage).toBe(50);
    expect(result.budgets[1].spent).toBe(0);
    expect(result.budgets[1].percentage).toBe(0);
  });

  it("upserts a budget using composite unique key", async () => {
    const saved = { id: "b1", userId: "u1", category: "comida", amount: 500, month: 4, year: 2026 };
    prismaMock.budget.upsert.mockResolvedValue(saved);

    const res = await upsertBudget("u1", {
      category: "comida",
      amount: 500,
      month: 4,
      year: 2026,
    });

    expect(res).toEqual(saved);
    expect(prismaMock.budget.upsert).toHaveBeenCalledWith({
      where: {
        userId_category_month_year: {
          userId: "u1",
          category: "comida",
          month: 4,
          year: 2026,
        },
      },
      update: { amount: 500 },
      create: { category: "comida", amount: 500, month: 4, year: 2026, userId: "u1" },
    });
  });

  it("enforces user ownership on updateBudget and deleteBudget", async () => {
    prismaMock.budget.findFirst.mockResolvedValueOnce(null);
    expect(await updateBudget("u1", "missing", { amount: 300 })).toBeNull();
    expect(prismaMock.budget.update).not.toHaveBeenCalled();

    prismaMock.budget.findFirst.mockResolvedValueOnce({ id: "b1", userId: "u1" });
    prismaMock.budget.update.mockResolvedValueOnce({ id: "b1", amount: 300 });
    expect(await updateBudget("u1", "b1", { amount: 300 })).toEqual({ id: "b1", amount: 300 });

    prismaMock.budget.findFirst.mockResolvedValueOnce(null);
    expect(await deleteBudget("u1", "missing")).toBe(false);
    expect(prismaMock.budget.delete).not.toHaveBeenCalled();

    prismaMock.budget.findFirst.mockResolvedValueOnce({ id: "b1", userId: "u1" });
    prismaMock.budget.delete.mockResolvedValueOnce({ id: "b1" });
    expect(await deleteBudget("u1", "b1")).toBe(true);
  });
});
