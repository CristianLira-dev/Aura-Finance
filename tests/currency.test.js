import { describe, expect, it } from "vitest";
import {
  appendDigitToCents,
  appendDigitsToCents,
  centsToNumber,
  digitsToCents,
  formatCurrency,
  formatCurrencyFromCents,
  numberToCents,
  removeLastDigitFromCents,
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

  it("sempre empurra os dígitos da direita para a esquerda a partir dos centavos", () => {
    let cents = 0;

    cents = appendDigitToCents(cents, "5");
    expect(cents).toBe(5);
    expect(formatCurrencyFromCents(cents)).toBe("R$ 0,05");

    cents = appendDigitToCents(cents, "1");
    expect(cents).toBe(51);
    expect(formatCurrencyFromCents(cents)).toBe("R$ 0,51");

    cents = appendDigitToCents(cents, "0");
    expect(cents).toBe(510);
    expect(formatCurrencyFromCents(cents)).toBe("R$ 5,10");
  });

  it("remove somente o último dígito monetário ao apagar", () => {
    expect(removeLastDigitFromCents(510)).toBe(51);
    expect(removeLastDigitFromCents(51)).toBe(5);
    expect(removeLastDigitFromCents(5)).toBe(0);
    expect(removeLastDigitFromCents(0)).toBe(0);
  });

  it("mantém a mesma regra ao colar uma sequência de números", () => {
    expect(appendDigitsToCents(0, "510")).toBe(510);
    expect(appendDigitsToCents(5, "10")).toBe(510);
    expect(formatCurrencyFromCents(appendDigitsToCents(0, "5,10"))).toBe("R$ 5,10");
  });
});
