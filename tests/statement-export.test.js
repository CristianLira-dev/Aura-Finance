import { describe, expect, it } from "vitest";
import { buildCsv, buildOfx, buildPdf } from "../backend/statement-export.js";

const range = { from: "2026-08-01", to: "2026-08-14" };
const transactions = [
  {
    id: "income-1",
    type: "income",
    amount: 1500,
    description: "Transferência recebida",
    category: "Salário",
    date: "2026-08-02",
  },
  {
    id: "expense-1",
    type: "expense",
    amount: 25.5,
    description: "Compra no débito",
    category: "Alimentação",
    date: "2026-08-03",
  },
];

describe("exportação de extrato", () => {
  it("gera CSV com cabeçalho, valores e resumo do período", () => {
    const csv = buildCsv(transactions, range);

    expect(csv).toContain('"Data";"Tipo";"Descrição";"Categoria";"Valor (R$)";"Movimentação (R$)"');
    expect(csv).toContain("Receita");
    expect(csv).toContain("-25,50");
    expect(csv).toContain("Resultado do período");
    expect(csv).toContain("1474,50");
  });

  it("gera OFX com créditos, débitos e identificadores das transações", () => {
    const ofx = buildOfx(transactions, range);

    expect(ofx).toContain("<OFX>");
    expect(ofx).toContain("<TRNTYPE>CREDIT</TRNTYPE>");
    expect(ofx).toContain("<TRNTYPE>DEBIT</TRNTYPE>");
    expect(ofx).toContain("<TRNAMT>1500.00</TRNAMT>");
    expect(ofx).toContain("<TRNAMT>-25.50</TRNAMT>");
    expect(ofx).toContain("<FITID>expense-1</FITID>");
  });

  it("gera um PDF válido sem alterar a lista de transações", async () => {
    const original = JSON.stringify(transactions);
    const pdf = await buildPdf(transactions, range);

    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(1000);
    expect(JSON.stringify(transactions)).toBe(original);
  });
});
