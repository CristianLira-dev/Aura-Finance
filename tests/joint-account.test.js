import { describe, expect, it } from "vitest";
import {
  JOINT_ACCOUNT_ROLES,
  JOINT_TRANSACTION_TYPES,
  maskEmail,
  normalizeJointAccountName,
  validateJointTransactionInput,
} from "../backend/joint-accounts.js";

describe("Conta Conjunta", () => {
  it("normaliza nomes válidos e rejeita nomes vazios ou longos", () => {
    expect(normalizeJointAccountName("  Casa  ")).toBe("Casa");
    expect(normalizeJointAccountName("")).toBeNull();
    expect(normalizeJointAccountName("a".repeat(121))).toBeNull();
  });

  it("mantém papéis e tipos financeiros suportados", () => {
    expect(JOINT_ACCOUNT_ROLES).toEqual(["owner", "member"]);
    expect(JOINT_TRANSACTION_TYPES).toEqual(["income", "expense", "investment"]);
  });

  it("mascara e-mails antes de exibi-los em pesquisas e convites", () => {
    expect(maskEmail("roberto233@gmail.com")).toBe("ro*****@gmail.com");
    expect(maskEmail("a@x.com")).toBe("a**@x.com");
    expect(maskEmail("invalido")).toBe("");
  });

  it("valida uma movimentação conjunta completa", () => {
    expect(validateJointTransactionInput({
      type: "expense",
      amount: 450.9,
      description: "Supermercado",
      category: "Alimentação",
      notes: "Compra do mês",
      date: "2026-08-20",
    })).toBeNull();
  });

  it("rejeita tipo, valor, categoria e data inválidos", () => {
    expect(validateJointTransactionInput({ type: "transfer", amount: 1, description: "x", category: "x", date: "2026-08-20" })).toContain("Tipo");
    expect(validateJointTransactionInput({ type: "expense", amount: 0, description: "x", category: "x", date: "2026-08-20" })).toContain("valor");
    expect(validateJointTransactionInput({ type: "expense", amount: 1, description: "x", category: "", date: "2026-08-20" })).toContain("categoria");
    expect(validateJointTransactionInput({ type: "expense", amount: 1, description: "x", category: "x", date: "20/08/2026" })).toContain("data");
  });
});
