import { describe, expect, it } from "vitest";
import { getRecordSelectionSummary } from "../src/lib/recordSelectionSummary.js";

describe("resumo de registros selecionados", () => {
  it("mostra apenas os gastos quando somente despesas são selecionadas", () => {
    expect(getRecordSelectionSummary([
      { type: "expense", amount: 100 },
      { type: "expense", amount: 30.26 },
    ])).toMatchObject({
      expense: 130.26,
      showExpense: true,
      showIncome: false,
      showBalance: false,
    });
  });

  it("mostra receitas, gastos e saldo quando há receitas e despesas", () => {
    expect(getRecordSelectionSummary([
      { type: "income", amount: 500 },
      { type: "expense", amount: 120 },
      { type: "expense", amount: 30 },
    ])).toMatchObject({
      income: 500,
      expense: 150,
      balance: 350,
      showIncome: true,
      showExpense: true,
      showBalance: true,
    });
  });

  it("mostra apenas o saldo quando somente receitas são selecionadas", () => {
    expect(getRecordSelectionSummary([
      { type: "income", amount: 900 },
      { type: "income", amount: 100 },
    ])).toMatchObject({
      income: 1000,
      balance: 1000,
      showIncome: false,
      showExpense: false,
      showBalance: true,
    });
  });

  it("ignora investimentos na seleção financeira", () => {
    expect(getRecordSelectionSummary([
      { type: "investment", amount: 1000 },
    ])).toEqual({
      hasSelection: false,
      selectedCount: 0,
      income: 0,
      expense: 0,
      balance: 0,
      showIncome: false,
      showExpense: false,
      showBalance: false,
    });
  });
});
