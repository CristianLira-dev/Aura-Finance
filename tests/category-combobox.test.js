import { describe, expect, it } from "vitest";
import { categoryOptions, getCategorySuggestions } from "../src/components/CategoryCombobox/categoryOptions";

describe("CategoryCombobox", () => {
  it("oferece 10 categorias para despesas", () => {
    expect(categoryOptions.expense).toHaveLength(10);
    expect(getCategorySuggestions("expense", "").map((option) => option.value)).toEqual(categoryOptions.expense);
  });

  it("oferece 10 categorias diferentes para receitas", () => {
    expect(categoryOptions.income).toHaveLength(10);
    expect(getCategorySuggestions("income", "").map((option) => option.value)).toEqual(categoryOptions.income);
    expect(getCategorySuggestions("income", "sal").map((option) => option.value)).toEqual(["Salário"]);
  });

  it("oferece 10 categorias para investimentos", () => {
    expect(categoryOptions.investment).toHaveLength(10);
    expect(getCategorySuggestions("investment", "").map((option) => option.value)).toEqual(categoryOptions.investment);
    expect(getCategorySuggestions("investment", "tes").map((option) => option.value)).toEqual(["Tesouro Direto"]);
  });

  it("filtra as sugestões e permite uma categoria personalizada", () => {
    expect(getCategorySuggestions("expense", "mor").map((option) => option.value)).toEqual(["Moradia"]);
    expect(getCategorySuggestions("expense", "Pets")).toEqual([
      { value: "Pets", label: "Usar “Pets”", isCustom: true },
    ]);
  });

  it("preserva a categoria atual ao editar um registro", () => {
    expect(getCategorySuggestions("expense", "Moradia").find((option) => option.value === "Moradia")).toMatchObject({
      value: "Moradia",
      isCustom: false,
    });
  });
});
