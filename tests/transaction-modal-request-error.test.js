import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function readTransactionModalSource() {
  const modalPath = fileURLToPath(new URL("../src/components/TransactionModal/TransactionModal.jsx", import.meta.url));
  return fs.readFileSync(modalPath, "utf8");
}

describe("erros após requisição no modal de transações", () => {
  it("fecha o modal antes de exibir o toast de erro no fluxo manual", () => {
    const source = readTransactionModalSource();
    const manualCatch = source.slice(
      source.lastIndexOf("} catch (error) {"),
      source.indexOf("} finally {", source.lastIndexOf("} catch (error) {")),
    );

    expect(manualCatch).toContain("const message = translateErrorMessage(error, fallback);");
    expect(manualCatch.indexOf("handleClose();")).toBeGreaterThan(-1);
    expect(manualCatch.indexOf("notify({ title, message, variant: \"error\" });")).toBeGreaterThan(manualCatch.indexOf("handleClose();"));
  });

  it("também fecha o modal e usa toast quando a requisição com IA falha", () => {
    const source = readTransactionModalSource();
    const firstCatchIndex = source.indexOf("} catch (error) {");
    const aiCatch = source.slice(firstCatchIndex, source.indexOf("} finally {", firstCatchIndex));

    expect(aiCatch).toContain("const message = translateErrorMessage(error, fallback);");
    expect(aiCatch.indexOf("handleClose();")).toBeGreaterThan(-1);
    expect(aiCatch.indexOf("notify({ title, message, variant: \"error\" });")).toBeGreaterThan(aiCatch.indexOf("handleClose();"));
    expect(aiCatch).not.toContain("setAiError(");
  });
});
