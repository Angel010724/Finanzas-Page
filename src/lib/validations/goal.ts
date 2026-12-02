import { z } from "zod";

export const GOAL_PRIORITIES = ["high", "medium", "low"] as const;

export const createGoalSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  targetAmount: z.number().positive("El monto debe ser positivo"),
  savedAmount: z.number().min(0, "El monto ahorrado no puede ser negativo").default(0),
  deadline: z.string().nullish(),
  category: z.string().optional().default("general"),
  priority: z.enum(GOAL_PRIORITIES).optional().default("medium"),
  description: z.string().nullish(),
});

export const updateGoalSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").optional(),
  targetAmount: z.number().positive("El monto debe ser positivo").optional(),
  savedAmount: z.number().min(0, "El monto ahorrado no puede ser negativo").optional(),
  addAmount: z.number().positive("El monto a agregar debe ser positivo").optional(),
  note: z.string().nullish(),
  deadline: z.string().nullish(),
  category: z.string().optional(),
  priority: z.enum(GOAL_PRIORITIES).optional(),
  description: z.string().nullish(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
