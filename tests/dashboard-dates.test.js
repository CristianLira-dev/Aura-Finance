import { describe, expect, it } from "vitest";
import {
  formatScheduledDate,
  formatTransactionDate,
  getScheduledSortTimestamp,
  parseIsoDate,
} from "../src/lib/dashboardDates";
import { SCHEDULE_MODE } from "../src/lib/transactions";

const formatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

describe("dashboard date safety", () => {
  it("não tenta formatar uma data fixa ausente", () => {
    expect(parseIsoDate(null)).toBeNull();
    expect(formatTransactionDate(null, formatter)).toBe("Data não informada");
    expect(formatScheduledDate({ nextDate: null }, formatter)).toBe("Data não informada");
  });

  it("exibe o mês de referência para recorrências flexíveis sem nextDate", () => {
    const schedule = {
      scheduleMode: SCHEDULE_MODE.FLEXIBLE_MONTH,
      nextDate: null,
      nextReferenceMonth: "2026-10",
    };

    expect(formatScheduledDate(schedule, formatter)).toMatch(/outubro/i);
    expect(formatScheduledDate(schedule, formatter)).toContain("2026");
    expect(Number.isFinite(getScheduledSortTimestamp(schedule))).toBe(true);
  });

  it("mantém recorrências flexíveis e fixas ordenáveis sem RangeError", () => {
    const schedules = [
      {
        id: "flex",
        scheduleMode: SCHEDULE_MODE.FLEXIBLE_MONTH,
        nextDate: null,
        nextReferenceMonth: "2026-10",
      },
      {
        id: "fixed",
        scheduleMode: SCHEDULE_MODE.FIXED_DATE,
        nextDate: "2026-09-20",
      },
      {
        id: "invalid",
        scheduleMode: SCHEDULE_MODE.FIXED_DATE,
        nextDate: null,
      },
    ];

    const sorted = [...schedules].sort(
      (first, second) => getScheduledSortTimestamp(first) - getScheduledSortTimestamp(second),
    );

    expect(sorted.map((item) => item.id)).toEqual(["fixed", "flex", "invalid"]);
  });

  it("formata uma transação válida normalmente", () => {
    expect(formatTransactionDate("2026-09-05", formatter)).not.toBe("Data não informada");
  });
});
