import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function read(relativePath) {
  return fs.readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");
}

describe("saldo do resumo geral", () => {
  it("usa o saldo disponível real em vez de recalcular receitas - despesas - investimentos", () => {
    const dashboard = read("../src/components/Dashboard/Dashboard.jsx");
    const aura = read("../src/pages/aura.jsx");

    expect(dashboard).toContain("availableBalance = 0");
    expect(dashboard).toContain("animatedCurrency(availableBalance)");
    expect(dashboard).not.toContain("animatedCurrency(totalIncome - totalExpense - totalInvested)");
    expect(aura).toContain("totalInvested,\n    availableBalance,\n    scheduledTransactions");
  });
});
