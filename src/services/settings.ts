import { prisma } from "@/lib/db";
import type { UpdateSettingsInput } from "@/lib/validations/settings";

export async function getUserPreferredCurrency(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { preferredCurrency: true },
  });
  return user?.preferredCurrency || "USD";
}

export async function getUserSettings(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { aiProvider: true, aiApiKey: true, preferredCurrency: true },
  });

  return {
    aiProvider: user?.aiProvider ?? null,
    hasApiKey: Boolean(user?.aiApiKey),
    aiApiKeyPreview: user?.aiApiKey ? `...${user.aiApiKey.slice(-4)}` : null,
    preferredCurrency: user?.preferredCurrency || "USD",
  };
}

export async function updateUserSettings(userId: string, data: UpdateSettingsInput) {
  const updateData: {
    aiProvider?: string | null;
    aiApiKey?: string | null;
    preferredCurrency?: string;
  } = {};

  if (data.aiProvider !== undefined) {
    updateData.aiProvider = data.aiProvider || null;
  }
  if (data.aiApiKey !== undefined) {
    updateData.aiApiKey = data.aiApiKey || null;
  }
  if (data.preferredCurrency !== undefined) {
    updateData.preferredCurrency = data.preferredCurrency;
  }

  await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  return { message: "Configuración guardada" };
}
