import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function readSource(relativePath) {
  return fs.readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");
}

describe("descrição dos registros", () => {
  it("permite preencher descrição opcional no modal principal", () => {
    const source = readSource("../src/components/TransactionModal/TransactionModal.jsx");

    expect(source).toContain('id="transaction-description"');
    expect(source).toContain('value={description}');
    expect(source).toContain('onChange={(event) => setDescription(event.target.value)}');
    expect(source).toContain('Descrição (opcional)');
  });

  it("exibe a descrição na tabela de registros financeiros", () => {
    const source = readSource("../src/pages/AuraRoutePages.jsx");

    expect(source).toContain('<th>Descrição</th>');
    expect(source).toContain('data-label="Descrição"');
    expect(source).toContain('transaction.description || "Movimentação"');
  });

  it("exibe a descrição nos cards de lançamentos programados", () => {
    const source = readSource("../src/pages/AuraRoutePages.jsx");

    expect(source).toContain('<span>Nome / descrição</span>');
    expect(source).toContain('item.description || "Lançamento programado"');
  });
});
