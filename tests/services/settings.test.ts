import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: prismaMock,
}));

import {
  getUserPreferredCurrency,
  getUserSettings,
  updateUserSettings,
} from "@/services/settings";

describe("settings service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("masks API keys and defaults preferredCurrency to USD", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      aiProvider: "gemini",
      aiApiKey: "AIzaSySecret9876",
      preferredCurrency: "PAB",
    });

    const settings = await getUserSettings("u1");
    expect(settings).toEqual({
      aiProvider: "gemini",
      hasApiKey: true,
      aiApiKeyPreview: "...9876",
      preferredCurrency: "PAB",
    });

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    expect(await getUserPreferredCurrency("u1")).toBe("USD");
  });

  it("normalizes empty AI settings to null and updates preferredCurrency", async () => {
    prismaMock.user.update.mockResolvedValueOnce({ id: "u1" });

    const res = await updateUserSettings("u1", {
      aiProvider: "",
      aiApiKey: "",
      preferredCurrency: "EUR",
    });

    expect(res).toEqual({ message: "Configuración guardada" });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: {
        aiProvider: null,
        aiApiKey: null,
        preferredCurrency: "EUR",
      },
    });
  });
});
