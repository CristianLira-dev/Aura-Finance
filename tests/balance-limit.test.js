import { describe, expect, it } from "vitest";
import {
  buildBalanceLimitMessage as buildClientMessage,
  exceedsOutgoingTransactionLimit,
  getOutgoingTransactionLimit,
} from "../src/lib/balanceLimit";
import {
  buildBalanceLimitMessage as buildServerMessage,
  calculateAvailableBalance,
} from "../backend/balance-limit";
import { processScheduledTransactionsOnLogin } from "../src/lib/scheduledProcessing";

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return body; },
  };
}

describe("limite de saldo para transações", () => {
  it("calcula o saldo disponível ignorando lembretes pendentes", () => {
    const balance = calculateAvailableBalance({
      transactions: [
        { id: "income", type: "income", amount: 100, status: "PAID" },
        { id: "expense", type: "expense", amount: 30, status: "PAID" },
        { id: "pending", type: "expense", amount: 80, status: "PENDING" },
        { id: "investment", type: "investment", amount: 10, status: "PAID" },
      ],
      investmentBoxes: [{ id: "box", amount: 20 }],
    });

    expect(balance).toBe(40);
  });

  it("bloqueia uma despesa maior que o saldo e permite usar exatamente o saldo", () => {
    expect(exceedsOutgoingTransactionLimit({
      type: "expense",
      amount: 20,
      availableBalance: 10,
    })).toBe(true);

    expect(exceedsOutgoingTransactionLimit({
      type: "expense",
      amount: 10,
      availableBalance: 10,
    })).toBe(false);
  });

  it("ao editar uma despesa devolve o valor atual ao limite antes de validar", () => {
    const currentTransaction = { type: "expense", amount: 20, status: "PAID" };
    expect(getOutgoingTransactionLimit(10, currentTransaction)).toBe(30);
    expect(exceedsOutgoingTransactionLimit({
      type: "expense",
      amount: 31,
      availableBalance: 10,
      currentTransaction,
    })).toBe(true);
  });

  it("gera a mensagem de toast com o saldo disponível em reais", () => {
    const expected = "A transferência não pode ser concluída pois o limite de transação é R$ 10,00.";
    expect(buildClientMessage(10)).toBe(expected);
    expect(buildServerMessage(10)).toBe(expected);
  });

  it("não derruba o login quando uma recorrência fixa é bloqueada por saldo insuficiente", async () => {
    const calls = [];
    const fetchImpl = async (input, options = {}) => {
      const path = new URL(input, "http://localhost").pathname;
      const method = String(options.method || "GET").toUpperCase();
      calls.push({ method, path });

      if (method === "GET" && path === "/api/financial-schedules") {
        return jsonResponse([{
          id: "aluguel",
          type: "expense",
          amount: 20,
          description: "Aluguel",
          category: "Moradia",
          nextDate: "2026-09-21",
          recurrence: "monthly",
          scheduleMode: "FIXED_DATE",
        }]);
      }
      if (method === "GET" && path === "/api/financial-transactions") return jsonResponse([]);
      if (method === "POST" && path === "/api/transactions") {
        return jsonResponse({
          error: buildServerMessage(10),
          code: "INSUFFICIENT_BALANCE",
          availableBalance: 10,
        }, 422);
      }
      return jsonResponse({ error: `Rota inesperada: ${method} ${path}` }, 500);
    };

    const result = await processScheduledTransactionsOnLogin({
      token: "token-valido",
      currentDate: "2026-09-21",
      fetchImpl,
    });

    expect(result).toMatchObject({ processed: 0, insufficientFunds: 1, schedulesUpdated: 0 });
    expect(calls.some((call) => call.method === "PATCH" && call.path.includes("scheduled-transactions"))).toBe(false);
  });
});
