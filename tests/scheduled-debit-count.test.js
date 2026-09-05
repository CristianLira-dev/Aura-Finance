import { describe, expect, it } from "vitest";
import {
  AUTO_SCHEDULE_PREFIX,
  IMMEDIATE_RECURRING_NOTE,
  countScheduledRealizedTransactions,
} from "../src/lib/scheduledDebitCount";

const schedule = {
  id: "schedule-1",
  type: "income",
  amount: 1500,
  description: "Salário",
  category: "Renda",
  debitsCount: 0,
};

describe("contagem de lançamentos programados realizados", () => {
  it("conta como +1 uma receita recorrente do dia atual já adicionada aos registros", () => {
    const transactions = [{
      id: "transaction-1",
      type: "income",
      amount: 1500,
      description: "Salário",
      category: "Renda",
      notes: IMMEDIATE_RECURRING_NOTE,
      date: "2026-09-05",
    }];

    expect(countScheduledRealizedTransactions(schedule, transactions)).toBe(1);
  });

  it("ignora um lançamento imediato que pertence a outro agendamento", () => {
    const transactions = [{
      type: "income",
      amount: 1200,
      description: "Freelance",
      category: "Renda extra",
      notes: IMMEDIATE_RECURRING_NOTE,
      date: "2026-09-05",
    }];

    expect(countScheduledRealizedTransactions(schedule, transactions)).toBe(0);
  });

  it("conta cobranças automáticas posteriores pelo identificador do agendamento", () => {
    const transactions = [
      { notes: `${AUTO_SCHEDULE_PREFIX}:schedule-1:2026-10-05` },
      { notes: `${AUTO_SCHEDULE_PREFIX}:schedule-1:2026-11-05` },
      { notes: `${AUTO_SCHEDULE_PREFIX}:outro-agendamento:2026-11-05` },
    ];

    expect(countScheduledRealizedTransactions(schedule, transactions)).toBe(2);
  });

  it("soma o primeiro lançamento imediato às cobranças automáticas posteriores", () => {
    const transactions = [
      {
        type: "income",
        amount: 1500,
        description: "Salário",
        category: "Renda",
        notes: IMMEDIATE_RECURRING_NOTE,
      },
      { notes: `${AUTO_SCHEDULE_PREFIX}:schedule-1:2026-10-05` },
    ];

    expect(countScheduledRealizedTransactions(schedule, transactions)).toBe(2);
  });

  it("só conta um lembrete flexível depois que ele recebe baixa manual", () => {
    const flexibleSchedule = {
      id: "cabelo",
      type: "expense",
      amount: 80,
      description: "Corte de cabelo",
      category: "Cuidados pessoais",
      debitsCount: 0,
    };
    const pending = {
      id: "reminder-1",
      type: "expense",
      amount: 80,
      status: "PENDING",
      sourceScheduleId: "cabelo",
      referenceMonth: "2026-09",
      date: null,
    };
    const paid = {
      ...pending,
      status: "PAID",
      date: "2026-09-05",
    };

    expect(countScheduledRealizedTransactions(flexibleSchedule, [pending])).toBe(0);
    expect(countScheduledRealizedTransactions(flexibleSchedule, [paid])).toBe(1);
  });

  it("preserva uma contagem persistida maior que a observada nos registros", () => {
    expect(countScheduledRealizedTransactions({ ...schedule, debitsCount: 4 }, [])).toBe(4);
  });
});
