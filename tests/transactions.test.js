import { describe, expect, it } from "vitest";
import {
  formatReferenceMonth,
  getReferenceMonth,
  getTransactionStatus,
  isFinanciallyEffectiveTransaction,
  isPendingTransaction,
  TRANSACTION_STATUS,
} from "../src/lib/transactions";

describe("status financeiro das transações", () => {
  it("mantém transações antigas sem status como pagas por compatibilidade", () => {
    const legacyTransaction = { type: "expense", amount: 50, date: "2026-09-05" };

    expect(getTransactionStatus(legacyTransaction)).toBe(TRANSACTION_STATUS.PAID);
    expect(isPendingTransaction(legacyTransaction)).toBe(false);
    expect(isFinanciallyEffectiveTransaction(legacyTransaction)).toBe(true);
  });

  it("não considera uma despesa PENDING no saldo financeiro", () => {
    const reminder = {
      type: "expense",
      amount: 80,
      status: "PENDING",
      date: null,
      referenceMonth: "2026-09",
    };

    expect(isPendingTransaction(reminder)).toBe(true);
    expect(isFinanciallyEffectiveTransaction(reminder)).toBe(false);
  });

  it("passa a considerar a despesa quando o status muda para PAID", () => {
    const paidReminder = {
      type: "expense",
      amount: 80,
      status: "PAID",
      date: "2026-09-05",
      referenceMonth: "2026-09",
    };

    expect(isPendingTransaction(paidReminder)).toBe(false);
    expect(isFinanciallyEffectiveTransaction(paidReminder)).toBe(true);
  });

  it("normaliza e formata o mês de referência", () => {
    expect(getReferenceMonth("2026-09-01")).toBe("2026-09");
    expect(getReferenceMonth({ referenceMonth: "2026-09" })).toBe("2026-09");
    expect(formatReferenceMonth("2026-09")).toBe("setembro de 2026");
  });
});
