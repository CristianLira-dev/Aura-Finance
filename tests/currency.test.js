import { describe, expect, it } from "vitest";
import {
  centsToNumber,
  digitsToCents,
  formatCurrency,
  formatCurrencyFromCents,
  numberToCents,
} from "../src/lib/currency";

describe("utilitários de moeda brasileira", () => {
  it.each([
    ["", 0],
    ["1500", 1500],
    ["R$ 1.500,00", 150000],
    ["abc1500xyz", 1500],
  ])("mantém somente dígitos ao converter %s", (value, expected) => {
    expect(digitsToCents(value)).toBe(expected);
  });

  it.each([
    [0, "R$ 0,00"],
    [1500, "R$ 15,00"],
    [15000, "R$ 150,00"],
    [150000, "R$ 1.500,00"],
  ])("formata %i centavos no padrão brasileiro", (cents, expected) => {
    expect(formatCurrencyFromCents(cents)).toBe(expected);
  });

  it("preserva os valores numéricos usados nos cálculos", () => {
    expect(centsToNumber(150000)).toBe(1500);
    expect(numberToCents(1500)).toBe(150000);
    expect(formatCurrency(1500)).toBe("R$ 1.500,00");
  });
});
