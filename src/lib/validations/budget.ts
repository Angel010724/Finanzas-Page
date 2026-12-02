import { z } from "zod";

export const createBudgetSchema = z.object({
  category: z.string().min(1, "La categoría es requerida"),
  amount: z.number().positive("El monto debe ser positivo"),
  month: z.number().int("El mes debe ser un número entero").min(1).max(12),
  year: z.number().int("El año debe ser un número entero").min(2020).max(2100),
});

export const updateBudgetSchema = z.object({
  amount: z.number().positive("El monto debe ser positivo"),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
