import { beforeEach, describe, expect, it, vi } from "vitest";

const txClientMock = vi.hoisted(() => ({
  goal: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  savingsEntry: {
    create: vi.fn(),
    findFirst: vi.fn(),
    delete: vi.fn(),
  },
}));

const prismaMock = vi.hoisted(() => ({
  goal: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  savingsEntry: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import {
  createGoal,
  deleteGoal,
  deleteGoalSaving,
  listGoalSavings,
  listGoals,
  updateGoal,
} from "@/services/goals";

describe("goals service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof txClientMock) => Promise<unknown>) => callback(txClientMock)
    );
  });

  it("wraps savings entry creation and savedAmount increment inside prisma.$transaction", async () => {
    const now = new Date(2026, 2, 15);
    txClientMock.goal.findFirst.mockResolvedValue({
      id: "g1",
      userId: "u1",
      name: "Viaje",
      targetAmount: 2000,
      savedAmount: 500,
      deadline: null,
      createdAt: now,
      updatedAt: now,
    });
    txClientMock.savingsEntry.create.mockResolvedValue({
      id: "s1",
      goalId: "g1",
      amount: 250,
      note: "Quincena",
      createdAt: now,
    });
    txClientMock.goal.update.mockResolvedValue({
      id: "g1",
      userId: "u1",
      name: "Viaje",
      targetAmount: 2000,
      savedAmount: 750,
      deadline: null,
      category: "viaje",
      priority: "high",
      description: null,
      createdAt: now,
      updatedAt: now,
      savings: [{ id: "s1", goalId: "g1", amount: 250, note: "Quincena", createdAt: now }],
    });

    const updated = await updateGoal("u1", "g1", { addAmount: 250, note: "Quincena" });

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(txClientMock.savingsEntry.create).toHaveBeenCalledWith({
      data: { goalId: "g1", amount: 250, note: "Quincena" },
    });
    expect(txClientMock.goal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "g1" },
        data: expect.objectContaining({ savedAmount: 750 }),
      })
    );
    expect(updated?.savedAmount).toBe(750);
    expect(updated?.savings).toHaveLength(1);
    expect(typeof updated?.savings[0].createdAt).toBe("string");
  });

  it("propagates transaction failure if goal update fails after creating savings entry", async () => {
    txClientMock.goal.findFirst.mockResolvedValue({
      id: "g1",
      userId: "u1",
      savedAmount: 100,
    });
    txClientMock.savingsEntry.create.mockResolvedValue({ id: "s1" });
    txClientMock.goal.update.mockRejectedValue(new Error("DB write failed"));

    await expect(updateGoal("u1", "g1", { addAmount: 50 })).rejects.toThrow("DB write failed");
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
  });

  it("deletes a savings entry atomically and clamps savedAmount at 0", async () => {
    txClientMock.goal.findFirst.mockResolvedValueOnce({
      id: "g1",
      userId: "u1",
      savedAmount: 80,
    });
    txClientMock.savingsEntry.findFirst.mockResolvedValueOnce({
      id: "e1",
      goalId: "g1",
      amount: 120,
    });

    const status = await deleteGoalSaving("u1", "g1", "e1");

    expect(status).toBe("deleted");
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(txClientMock.savingsEntry.delete).toHaveBeenCalledWith({ where: { id: "e1" } });
    expect(txClientMock.goal.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { savedAmount: 0 },
    });
  });

  it("returns goal_not_found or entry_not_found on deleteGoalSaving when missing", async () => {
    txClientMock.goal.findFirst.mockResolvedValueOnce(null);
    expect(await deleteGoalSaving("u1", "missing", "e1")).toBe("goal_not_found");

    txClientMock.goal.findFirst.mockResolvedValueOnce({ id: "g1", userId: "u1", savedAmount: 100 });
    txClientMock.savingsEntry.findFirst.mockResolvedValueOnce(null);
    expect(await deleteGoalSaving("u1", "g1", "missing")).toBe("entry_not_found");
  });

  it("lists, creates, deletes goals and lists goal savings with ISO dates", async () => {
    const now = new Date(2026, 3, 1);
    prismaMock.goal.findMany.mockResolvedValueOnce([
      {
        id: "g1",
        userId: "u1",
        name: "Auto",
        targetAmount: 10000,
        savedAmount: 2000,
        deadline: now,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    const list = await listGoals("u1");
    expect(list[0].deadline).toBe(now.toISOString());

    prismaMock.goal.create.mockResolvedValueOnce({
      id: "g2",
      userId: "u1",
      name: "Laptop",
      targetAmount: 1500,
      savedAmount: 0,
      deadline: null,
      category: "tecnologia",
      priority: "medium",
      description: null,
      createdAt: now,
      updatedAt: now,
    });
    const created = await createGoal("u1", {
      name: "Laptop",
      targetAmount: 1500,
      savedAmount: 0,
      category: "tecnologia",
      priority: "medium",
    });
    expect(created.id).toBe("g2");
    expect(created.deadline).toBeNull();

    prismaMock.goal.findFirst.mockResolvedValueOnce(null);
    expect(await listGoalSavings("u1", "missing")).toBeNull();

    prismaMock.goal.findFirst.mockResolvedValueOnce({ id: "g1", userId: "u1" });
    prismaMock.savingsEntry.findMany.mockResolvedValueOnce([
      { id: "s1", goalId: "g1", amount: 100, note: null, createdAt: now },
    ]);
    const entries = await listGoalSavings("u1", "g1");
    expect(entries).toEqual([
      { id: "s1", goalId: "g1", amount: 100, note: null, createdAt: now.toISOString() },
    ]);

    prismaMock.goal.findFirst.mockResolvedValueOnce({ id: "g1", userId: "u1" });
    prismaMock.goal.delete.mockResolvedValueOnce({ id: "g1" });
    expect(await deleteGoal("u1", "g1")).toBe(true);
  });
});
