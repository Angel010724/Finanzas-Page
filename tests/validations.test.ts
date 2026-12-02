import { describe, expect, it } from "vitest";
import {
  createTransactionSchema,
  updateTransactionSchema,
  createBudgetSchema,
  updateBudgetSchema,
  createGoalSchema,
  updateGoalSchema,
  updateSettingsSchema,
  registerSchema,
} from "@/lib/validations";

describe("validation schemas", () => {
  describe("transaction schemas", () => {
    it("accepts a valid minimal transaction and applies defaults", () => {
      const parsed = createTransactionSchema.parse({
        type: "expense",
        amount: 45.5,
        category: "Comida",
        date: "2026-03-15",
      });

      expect(parsed).toEqual({
        type: "expense",
        amount: 45.5,
        category: "Comida",
        date: "2026-03-15",
        recurring: false,
        currency: "USD",
      });
    });

    it("accepts a full recurring transaction", () => {
      const parsed = createTransactionSchema.parse({
        type: "income",
        amount: 1200,
        category: "Salario",
        description: "Quincena",
        date: "2026-03-15T12:00:00.000Z",
        recurring: true,
        recurringFrequency: "biweekly",
        currency: "PAB",
      });

      expect(parsed.recurring).toBe(true);
      expect(parsed.recurringFrequency).toBe("biweekly");
      expect(parsed.currency).toBe("PAB");
    });

    it("rejects invalid transaction payloads", () => {
      expect(
        createTransactionSchema.safeParse({
          type: "transfer",
          amount: 100,
          category: "Otros",
          date: "2026-03-15",
        }).success
      ).toBe(false);

      expect(
        createTransactionSchema.safeParse({
          type: "expense",
          amount: 0,
          category: "Comida",
          date: "2026-03-15",
        }).success
      ).toBe(false);

      expect(
        createTransactionSchema.safeParse({
          type: "expense",
          amount: -25,
          category: "Comida",
          date: "2026-03-15",
        }).success
      ).toBe(false);

      expect(
        createTransactionSchema.safeParse({
          type: "expense",
          amount: 25,
          category: "",
          date: "2026-03-15",
        }).success
      ).toBe(false);

      expect(
        createTransactionSchema.safeParse({
          type: "expense",
          amount: 25,
          category: "Comida",
          date: "not-a-date",
        }).success
      ).toBe(false);

      expect(
        createTransactionSchema.safeParse({
          type: "expense",
          amount: 25,
          category: "Comida",
          date: "2026-03-15",
          recurringFrequency: "daily",
        }).success
      ).toBe(false);
    });

    it("validates partial updates in updateTransactionSchema", () => {
      expect(updateTransactionSchema.safeParse({}).success).toBe(true);
      expect(
        updateTransactionSchema.safeParse({
          amount: 99.99,
          description: null,
        }).success
      ).toBe(true);
      expect(
        updateTransactionSchema.safeParse({ amount: -10 }).success
      ).toBe(false);
    });
  });

  describe("budget schemas", () => {
    it("accepts valid budget creation payloads at boundaries", () => {
      expect(
        createBudgetSchema.safeParse({
          category: "Vivienda",
          amount: 800,
          month: 1,
          year: 2020,
        }).success
      ).toBe(true);

      expect(
        createBudgetSchema.safeParse({
          category: "Vivienda",
          amount: 800,
          month: 12,
          year: 2100,
        }).success
      ).toBe(true);
    });

    it("rejects out-of-range or non-integer budget fields", () => {
      expect(
        createBudgetSchema.safeParse({
          category: "",
          amount: 500,
          month: 5,
          year: 2026,
        }).success
      ).toBe(false);

      expect(
        createBudgetSchema.safeParse({
          category: "Comida",
          amount: 0,
          month: 5,
          year: 2026,
        }).success
      ).toBe(false);

      expect(
        createBudgetSchema.safeParse({
          category: "Comida",
          amount: 500,
          month: 0,
          year: 2026,
        }).success
      ).toBe(false);

      expect(
        createBudgetSchema.safeParse({
          category: "Comida",
          amount: 500,
          month: 13,
          year: 2026,
        }).success
      ).toBe(false);

      expect(
        createBudgetSchema.safeParse({
          category: "Comida",
          amount: 500,
          month: 5.5,
          year: 2026,
        }).success
      ).toBe(false);

      expect(
        createBudgetSchema.safeParse({
          category: "Comida",
          amount: 500,
          month: 5,
          year: 2019,
        }).success
      ).toBe(false);
    });

    it("validates budget updates", () => {
      expect(updateBudgetSchema.safeParse({ amount: 350 }).success).toBe(true);
      expect(updateBudgetSchema.safeParse({ amount: 0 }).success).toBe(false);
      expect(updateBudgetSchema.safeParse({ amount: -10 }).success).toBe(false);
      expect(updateBudgetSchema.safeParse({ amount: "350" }).success).toBe(false);
      expect(updateBudgetSchema.safeParse({}).success).toBe(false);
    });
  });

  describe("goal schemas", () => {
    it("accepts a minimal goal and applies defaults", () => {
      const parsed = createGoalSchema.parse({
        name: "Fondo de emergencia",
        targetAmount: 5000,
      });

      expect(parsed).toEqual({
        name: "Fondo de emergencia",
        targetAmount: 5000,
        savedAmount: 0,
        category: "general",
        priority: "medium",
      });
    });

    it("rejects invalid goal payloads", () => {
      expect(
        createGoalSchema.safeParse({ name: "", targetAmount: 1000 }).success
      ).toBe(false);
      expect(
        createGoalSchema.safeParse({ name: "Viaje", targetAmount: 0 }).success
      ).toBe(false);
      expect(
        createGoalSchema.safeParse({
          name: "Viaje",
          targetAmount: 1000,
          savedAmount: -1,
        }).success
      ).toBe(false);
      expect(
        createGoalSchema.safeParse({
          name: "Viaje",
          targetAmount: 1000,
          priority: "urgent",
        }).success
      ).toBe(false);
    });

    it("validates goal updates including savings shortcuts", () => {
      expect(
        updateGoalSchema.safeParse({
          addAmount: 150,
          note: "Bono mensual",
        }).success
      ).toBe(true);

      expect(
        updateGoalSchema.safeParse({
          savedAmount: 0,
          deadline: null,
        }).success
      ).toBe(true);

      expect(updateGoalSchema.safeParse({ addAmount: 0 }).success).toBe(false);
      expect(updateGoalSchema.safeParse({ savedAmount: -5 }).success).toBe(false);
    });
  });

  describe("settings schema", () => {
    it("accepts valid AI providers, clearing values, and supported currencies", () => {
      expect(
        updateSettingsSchema.safeParse({
          aiProvider: "gemini",
          aiApiKey: "AIzaSyTestKey",
          preferredCurrency: "PAB",
        }).success
      ).toBe(true);

      expect(
        updateSettingsSchema.safeParse({
          aiProvider: null,
          aiApiKey: null,
        }).success
      ).toBe(true);

      expect(
        updateSettingsSchema.safeParse({
          aiProvider: "",
          preferredCurrency: "EUR",
        }).success
      ).toBe(true);
    });

    it("rejects unsupported providers and currencies", () => {
      expect(
        updateSettingsSchema.safeParse({ aiProvider: "anthropic" }).success
      ).toBe(false);

      expect(
        updateSettingsSchema.safeParse({ preferredCurrency: "BTC" }).success
      ).toBe(false);
    });
  });

  describe("auth register schema", () => {
    it("accepts valid registration data", () => {
      expect(
        registerSchema.safeParse({
          name: "Ana",
          email: "ana@example.com",
          password: "secret123",
        }).success
      ).toBe(true);
    });

    it("rejects invalid name, email, or short password", () => {
      expect(
        registerSchema.safeParse({
          name: "A",
          email: "ana@example.com",
          password: "secret123",
        }).success
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: "Ana",
          email: "not-an-email",
          password: "secret123",
        }).success
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: "Ana",
          email: "ana@example.com",
          password: "12345",
        }).success
      ).toBe(false);
    });
  });
});
