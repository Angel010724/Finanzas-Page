import { prisma } from "@/lib/db";
import type { CreateGoalInput, UpdateGoalInput } from "@/lib/validations/goal";

export async function listGoals(userId: string) {
  const goals = await prisma.goal.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return goals.map((g) => ({
    ...g,
    deadline: g.deadline?.toISOString() ?? null,
    createdAt: g.createdAt.toISOString(),
    updatedAt: g.updatedAt.toISOString(),
  }));
}

export async function createGoal(userId: string, data: CreateGoalInput) {
  const goal = await prisma.goal.create({
    data: {
      userId,
      name: data.name,
      targetAmount: data.targetAmount,
      savedAmount: data.savedAmount,
      deadline: data.deadline ? new Date(data.deadline) : null,
      category: data.category,
      priority: data.priority,
      description: data.description ?? null,
    },
  });

  return {
    ...goal,
    deadline: goal.deadline?.toISOString() ?? null,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  };
}

export async function updateGoal(userId: string, id: string, data: UpdateGoalInput) {
  const goal = await prisma.$transaction(async (tx) => {
    const existing = await tx.goal.findFirst({ where: { id, userId } });
    if (!existing) return null;

    const updateData: {
      name?: string;
      targetAmount?: number;
      savedAmount?: number;
      deadline?: Date | null;
      category?: string;
      priority?: string;
      description?: string | null;
    } = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.targetAmount !== undefined) updateData.targetAmount = data.targetAmount;
    if (data.savedAmount !== undefined) updateData.savedAmount = data.savedAmount;
    if (data.deadline !== undefined) {
      updateData.deadline = data.deadline ? new Date(data.deadline) : null;
    }
    if (data.category !== undefined) updateData.category = data.category;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.description !== undefined) updateData.description = data.description;

    if (data.addAmount) {
      updateData.savedAmount = existing.savedAmount + data.addAmount;
      await tx.savingsEntry.create({
        data: {
          goalId: id,
          amount: data.addAmount,
          note: data.note ?? null,
        },
      });
    }

    return tx.goal.update({
      where: { id },
      data: updateData,
      include: { savings: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
  });

  if (!goal) return null;

  return {
    ...goal,
    deadline: goal.deadline?.toISOString() ?? null,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
    savings: goal.savings.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

export async function deleteGoal(userId: string, id: string): Promise<boolean> {
  const existing = await prisma.goal.findFirst({ where: { id, userId } });
  if (!existing) return false;

  await prisma.goal.delete({ where: { id } });
  return true;
}

export async function listGoalSavings(userId: string, goalId: string) {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId } });
  if (!goal) return null;

  const savings = await prisma.savingsEntry.findMany({
    where: { goalId },
    orderBy: { createdAt: "desc" },
  });

  return savings.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
  }));
}

export type DeleteGoalSavingResult = "deleted" | "goal_not_found" | "entry_not_found";

export async function deleteGoalSaving(
  userId: string,
  goalId: string,
  entryId: string
): Promise<DeleteGoalSavingResult> {
  return prisma.$transaction(async (tx) => {
    const goal = await tx.goal.findFirst({ where: { id: goalId, userId } });
    if (!goal) return "goal_not_found";

    const entry = await tx.savingsEntry.findFirst({ where: { id: entryId, goalId } });
    if (!entry) return "entry_not_found";

    await tx.savingsEntry.delete({ where: { id: entryId } });
    await tx.goal.update({
      where: { id: goalId },
      data: { savedAmount: Math.max(0, goal.savedAmount - entry.amount) },
    });

    return "deleted";
  });
}
