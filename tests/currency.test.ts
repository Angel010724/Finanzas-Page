import { describe, expect, it } from "vitest";
import {
  CURRENCIES,
  convert,
  formatCurrency,
  getCurrencySymbol,
} from "@/lib/currency";

describe("currency utilities", () => {
  describe("CURRENCIES", () => {
    it("contains the expected supported currencies", () => {
      const codes = CURRENCIES.map((c) => c.code);
      expect(codes).toEqual(["USD", "PAB", "EUR", "MXN", "COP", "CRC"]);
    });
  });

  describe("convert", () => {
    it("returns the same amount when source and target currencies match", () => {
      expect(convert(100, "USD", "USD")).toBe(100);
      expect(convert(250.75, "EUR", "EUR")).toBe(250.75);
      expect(convert(42, "UNKNOWN", "UNKNOWN")).toBe(42);
    });

    it("converts USD to PAB at 1:1 parity", () => {
      expect(convert(150, "USD", "PAB")).toBe(150);
      expect(convert(150, "PAB", "USD")).toBe(150);
    });

    it("converts from USD to other supported currencies using configured rates", () => {
      expect(convert(100, "USD", "EUR")).toBeCloseTo(92, 6);
      expect(convert(100, "USD", "MXN")).toBeCloseTo(1715, 6);
      expect(convert(10, "USD", "COP")).toBeCloseTo(39500, 6);
      expect(convert(10, "USD", "CRC")).toBeCloseTo(5100, 6);
    });

    it("converts cross-currency via USD accurately", () => {
      // 92 EUR -> 100 USD -> 1715 MXN
      expect(convert(92, "EUR", "MXN")).toBeCloseTo(1715, 6);
      // Round-trip stability
      const toCrc = convert(50, "EUR", "CRC");
      expect(convert(toCrc, "CRC", "EUR")).toBeCloseTo(50, 6);
    });

    it("falls back to rate 1 for unknown currencies", () => {
      expect(convert(100, "XYZ", "EUR")).toBeCloseTo(92, 6);
      expect(convert(92, "EUR", "XYZ")).toBeCloseTo(100, 6);
      expect(convert(50, "ABC", "XYZ")).toBe(50);
    });

    it("handles zero and negative amounts", () => {
      expect(convert(0, "USD", "EUR")).toBe(0);
      expect(convert(-100, "USD", "EUR")).toBeCloseTo(-92, 6);
    });
  });

  describe("formatCurrency", () => {
    it("defaults to USD with $ symbol and two decimal places", () => {
      const formatted = formatCurrency(1234.5);
      expect(formatted.startsWith("$")).toBe(true);
      expect(formatted).toContain("50");
    });

    it("uses the proper symbol for each supported currency", () => {
      expect(formatCurrency(10, "PAB").startsWith("B/.")).toBe(true);
      expect(formatCurrency(10, "EUR").startsWith("€")).toBe(true);
      expect(formatCurrency(10, "CRC").startsWith("₡")).toBe(true);
      expect(formatCurrency(10, "MXN").startsWith("$")).toBe(true);
    });

    it("rounds COP to whole numbers without decimals", () => {
      const expected = `$${Math.round(3950.6).toLocaleString("es")}`;
      expect(formatCurrency(3950.6, "COP")).toBe(expected);
      expect(formatCurrency(3950.6, "COP")).not.toContain(",6");
    });

    it("falls back to $ for unknown currency codes", () => {
      const expected = `$${(25).toLocaleString("es", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      expect(formatCurrency(25, "GBP")).toBe(expected);
    });

    it("handles zero and negative values", () => {
      const expectedZero = `$${(0).toLocaleString("es", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      expect(formatCurrency(0, "USD")).toBe(expectedZero);
      expect(formatCurrency(-42.5, "EUR")).toContain("-");
    });
  });

  describe("getCurrencySymbol", () => {
    it("returns the matching symbol for known currencies", () => {
      expect(getCurrencySymbol("USD")).toBe("$");
      expect(getCurrencySymbol("PAB")).toBe("B/.");
      expect(getCurrencySymbol("EUR")).toBe("€");
      expect(getCurrencySymbol("MXN")).toBe("$");
      expect(getCurrencySymbol("COP")).toBe("$");
      expect(getCurrencySymbol("CRC")).toBe("₡");
    });

    it("falls back to $ for unknown codes", () => {
      expect(getCurrencySymbol("JPY")).toBe("$");
      expect(getCurrencySymbol("")).toBe("$");
    });
  });
});
