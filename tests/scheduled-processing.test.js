import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  buildFlexibleReminderPlan,
  buildScheduledDuePlan,
  getAutomaticScheduleMarker,
  getCurrentIsoDate,
  processScheduledTransactionsOnLogin,
} from "../src/lib/scheduledProcessing";

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return body; },
  };
}

function createFinanceApi({ schedules = [], transactions = [] } = {}) {
  const state = {
    schedules: schedules.map((item) => ({ ...item })),
    transactions: transactions.map((item) => ({ ...item })),
    calls: [],
  };

  const fetchImpl = async (input, options = {}) => {
    const url = new URL(input, "http://localhost");
    const path = url.pathname;
    const method = String(options.method || "GET").toUpperCase();
    state.calls.push({ method, path, body: options.body ? JSON.parse(options.body) : null });

    if (method === "GET" && (path === "/api/financial-schedules" || path === "/api/scheduled-transactions")) {
      return jsonResponse(state.schedules.map((item) => ({ ...item })));
    }

    if (method === "GET" && (path === "/api/financial-transactions" || path === "/api/transactions")) {
      return jsonResponse(state.transactions.map((item) => ({ ...item })));
    }

    if (method === "POST" && path === "/api/transactions") {
      const body = JSON.parse(options.body);
      const transaction = { id: `tx-${state.transactions.length + 1}`, status: "PAID", ...body };
      state.transactions.push(transaction);
      return jsonResponse(transaction, 201);
    }

    if (method === "POST" && path === "/api/reminder-transactions") {
      const body = JSON.parse(options.body);
      const duplicate = state.transactions.find((item) => (
        String(item.sourceScheduleId || "") === String(body.sourceScheduleId || "")
        && item.referenceMonth === body.referenceMonth
      ));
      if (duplicate) return jsonResponse({ ...duplicate });

      const transaction = {
        id: `reminder-${state.transactions.length + 1}`,
        ...body,
        type: "expense",
        date: null,
        status: "PENDING",
        paidAt: null,
      };
      state.transactions.push(transaction);
      return jsonResponse(transaction, 201);
    }

    const scheduledMatch = path.match(/^\/api\/scheduled-transactions\/([^/]+)$/);
    if (scheduledMatch && method === "PATCH") {
      const id = decodeURIComponent(scheduledMatch[1]);
      const body = JSON.parse(options.body);
      const index = state.schedules.findIndex((item) => String(item.id) === id);
      if (index < 0) return jsonResponse({ error: "Agendamento não encontrado." }, 404);
      state.schedules[index] = { ...state.schedules[index], ...body };
      return jsonResponse({ ...state.schedules[index] });
    }

    const reminderScheduleMatch = path.match(/^\/api\/reminder-schedules\/([^/]+)$/);
    if (reminderScheduleMatch && method === "PATCH") {
      const id = decodeURIComponent(reminderScheduleMatch[1]);
      const body = JSON.parse(options.body);
      const index = state.schedules.findIndex((item) => String(item.id) === id);
      if (index < 0) return jsonResponse({ error: "Agendamento não encontrado." }, 404);
      state.schedules[index] = {
        ...state.schedules[index],
        ...body,
        scheduleMode: "FLEXIBLE_MONTH",
        nextDate: null,
      };
      return jsonResponse({ ...state.schedules[index] });
    }

    if (scheduledMatch && method === "DELETE") {
      const id = decodeURIComponent(scheduledMatch[1]);
      const index = state.schedules.findIndex((item) => String(item.id) === id);
      if (index < 0) return jsonResponse({ error: "Agendamento não encontrado." }, 404);
      state.schedules.splice(index, 1);
      return { ok: true, status: 204, async json() { return {}; } };
    }

    return jsonResponse({ error: `Rota de teste não tratada: ${method} ${path}` }, 500);
  };

  return { state, fetchImpl };
}

describe("processamento de lançamentos programados no login", () => {
  it("usa a data de São Paulo ao comparar vencimentos", () => {
    expect(getCurrentIsoDate(new Date("2026-09-05T02:30:00.000Z"))).toBe("2026-09-04");
    expect(getCurrentIsoDate(new Date("2026-09-05T15:00:00.000Z"))).toBe("2026-09-05");
  });

  it("recupera todas as mensalidades vencidas e mantém o dia-base no fim do mês", () => {
    expect(buildScheduledDuePlan({ nextDate: "2026-01-31", recurrence: "monthly" }, "2026-03-31")).toEqual({
      dueDates: ["2026-01-31", "2026-02-28", "2026-03-31"],
      nextDate: "2026-04-30",
      completed: false,
    });
  });

  it("recupera todos os meses de referência de um lembrete flexível", () => {
    expect(buildFlexibleReminderPlan({
      nextReferenceMonth: "2026-07",
      recurrence: "monthly",
    }, "2026-09-05")).toEqual({
      referenceMonths: ["2026-07", "2026-08", "2026-09"],
      nextReferenceMonth: "2026-10",
      completed: false,
    });
  });

  it("no login lança despesas e receitas com data fixa e avança a próxima cobrança", async () => {
    const { state, fetchImpl } = createFinanceApi({
      schedules: [
        {
          id: "aluguel",
          type: "expense",
          amount: 1200,
          description: "Aluguel",
          category: "Moradia",
          nextDate: "2026-07-05",
          recurrence: "monthly",
          scheduleMode: "FIXED_DATE",
        },
        {
          id: "bonus",
          type: "income",
          amount: 500,
          description: "Bônus",
          category: "Renda extra",
          nextDate: "2026-09-05",
          recurrence: "one-time",
          scheduleMode: "FIXED_DATE",
        },
      ],
    });

    const result = await processScheduledTransactionsOnLogin({
      apiBase: "http://api.local",
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl,
    });

    expect(result).toMatchObject({ processed: 4, expenses: 3, incomes: 1, remindersCreated: 0, schedulesUpdated: 2 });
    expect(state.transactions.map((item) => [item.type, item.date])).toEqual([
      ["expense", "2026-07-05"],
      ["expense", "2026-08-05"],
      ["expense", "2026-09-05"],
      ["income", "2026-09-05"],
    ]);
    expect(state.schedules).toHaveLength(1);
    expect(state.schedules[0]).toMatchObject({ id: "aluguel", nextDate: "2026-10-05" });
  });

  it("cria despesas flexíveis como PENDING sem data e sem debitar automaticamente", async () => {
    const { state, fetchImpl } = createFinanceApi({
      schedules: [{
        id: "cabelo",
        type: "expense",
        amount: 80,
        description: "Corte de cabelo",
        category: "Cuidados pessoais",
        nextDate: null,
        nextReferenceMonth: "2026-07",
        recurrence: "monthly",
        scheduleMode: "FLEXIBLE_MONTH",
      }],
    });

    const result = await processScheduledTransactionsOnLogin({
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl,
    });

    expect(result).toMatchObject({ processed: 0, expenses: 0, incomes: 0, remindersCreated: 3, schedulesUpdated: 1 });
    expect(state.transactions).toHaveLength(3);
    expect(state.transactions.map((item) => ({
      status: item.status,
      date: item.date,
      referenceMonth: item.referenceMonth,
      sourceScheduleId: item.sourceScheduleId,
    }))).toEqual([
      { status: "PENDING", date: null, referenceMonth: "2026-07", sourceScheduleId: "cabelo" },
      { status: "PENDING", date: null, referenceMonth: "2026-08", sourceScheduleId: "cabelo" },
      { status: "PENDING", date: null, referenceMonth: "2026-09", sourceScheduleId: "cabelo" },
    ]);
    expect(state.schedules[0]).toMatchObject({ nextReferenceMonth: "2026-10", scheduleMode: "FLEXIBLE_MONTH" });
    expect(state.calls.filter((call) => call.method === "POST" && call.path === "/api/transactions")).toHaveLength(0);
  });

  it("não duplica lembretes flexíveis já criados no mesmo mês", async () => {
    const api = createFinanceApi({
      schedules: [{
        id: "academia-flex",
        type: "expense",
        amount: 120,
        description: "Academia flexível",
        category: "Saúde",
        nextReferenceMonth: "2026-09",
        recurrence: "monthly",
        scheduleMode: "FLEXIBLE_MONTH",
      }],
      transactions: [{
        id: "lembrete-existente",
        type: "expense",
        amount: 120,
        description: "Academia flexível",
        category: "Saúde",
        status: "PENDING",
        date: null,
        referenceMonth: "2026-09",
        sourceScheduleId: "academia-flex",
      }],
    });

    const result = await processScheduledTransactionsOnLogin({
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl: api.fetchImpl,
    });

    expect(result.remindersCreated).toBe(0);
    expect(api.state.transactions).toHaveLength(1);
    expect(api.state.schedules[0].nextReferenceMonth).toBe("2026-10");
    expect(api.state.calls.filter((call) => call.method === "POST" && call.path === "/api/reminder-transactions")).toHaveLength(0);
  });

  it("não duplica uma cobrança fixa já registrada e ainda corrige a próxima data", async () => {
    const marker = getAutomaticScheduleMarker("internet", "2026-09-05");
    const { state, fetchImpl } = createFinanceApi({
      schedules: [{
        id: "internet",
        type: "expense",
        amount: 100,
        description: "Internet",
        category: "Contas",
        nextDate: "2026-09-05",
        recurrence: "monthly",
        scheduleMode: "FIXED_DATE",
      }],
      transactions: [{ id: "tx-antiga", type: "expense", amount: 100, notes: marker, date: "2026-09-05", status: "PAID" }],
    });

    const result = await processScheduledTransactionsOnLogin({
      apiBase: "",
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl,
    });

    expect(result.processed).toBe(1);
    expect(state.transactions).toHaveLength(1);
    expect(state.schedules[0].nextDate).toBe("2026-10-05");
    expect(state.calls.filter((call) => call.method === "POST" && call.path === "/api/transactions")).toHaveLength(0);
  });

  it("não processa novamente depois que a recorrência fixa já foi avançada", async () => {
    const api = createFinanceApi({
      schedules: [{
        id: "salario",
        type: "income",
        amount: 3000,
        description: "Salário",
        category: "Salário",
        nextDate: "2026-09-05",
        recurrence: "monthly",
        scheduleMode: "FIXED_DATE",
      }],
    });

    const first = await processScheduledTransactionsOnLogin({
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl: api.fetchImpl,
    });
    const second = await processScheduledTransactionsOnLogin({
      token: "token-valido",
      currentDate: "2026-09-05",
      fetchImpl: api.fetchImpl,
    });

    expect(first.processed).toBe(1);
    expect(second.processed).toBe(0);
    expect(api.state.transactions).toHaveLength(1);
    expect(api.state.schedules[0].nextDate).toBe("2026-10-05");
  });

  it("processa os agendamentos no Aura sem bloquear a navegação do login", () => {
    const loginPath = fileURLToPath(new URL("../src/pages/Login.jsx", import.meta.url));
    const auraPath = fileURLToPath(new URL("../src/pages/aura.jsx", import.meta.url));
    const loginSource = fs.readFileSync(loginPath, "utf8");
    const auraSource = fs.readFileSync(auraPath, "utf8");

    expect(loginSource).not.toContain("processScheduledTransactionsOnLogin");
    expect(loginSource).toContain('navigate(location.state?.from?.pathname || "/aura"');
    expect(auraSource).toContain("await processScheduledTransactionsOnLogin");
  });
});
