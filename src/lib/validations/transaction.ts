import { z } from "zod";

export const TRANSACTION_TYPES = ["income", "expense"] as const;
export const RECURRING_FREQUENCIES = ["weekly", "biweekly", "monthly", "yearly"] as const;

const validDateString = z
  .string()
  .min(1, "La fecha es requerida")
  .refine((val) => !Number.isNaN(Date.parse(val)), "Fecha inválida");

export const createTransactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount: z.number().positive("El monto debe ser positivo"),
  category: z.string().min(1, "La categoría es requerida"),
  description: z.string().optional(),
  date: validDateString,
  recurring: z.boolean().optional().default(false),
  recurringFrequency: z.enum(RECURRING_FREQUENCIES).nullish(),
  currency: z.string().min(1).optional().default("USD"),
});

export const updateTransactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES).optional(),
  amount: z.number().positive("El monto debe ser positivo").optional(),
  category: z.string().min(1, "La categoría es requerida").optional(),
  description: z.string().nullish(),
  date: validDateString.optional(),
  recurring: z.boolean().optional(),
  recurringFrequency: z.enum(RECURRING_FREQUENCIES).nullish(),
  currency: z.string().min(1).optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
