import { z } from "zod";
import { CURRENCIES } from "@/lib/currency";

export const AI_PROVIDERS = ["gemini", "openai", "groq"] as const;
export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [
  (typeof CURRENCIES)[number]["code"],
  ...(typeof CURRENCIES)[number]["code"][],
];

export const updateSettingsSchema = z.object({
  aiProvider: z.union([z.enum(AI_PROVIDERS), z.literal("")]).nullish(),
  aiApiKey: z.string().nullish(),
  preferredCurrency: z.enum(CURRENCY_CODES).optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
