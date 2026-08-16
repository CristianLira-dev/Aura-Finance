import { describe, expect, it } from "vitest";
import {
  createCalendarDays,
  formatBrDate,
  formatIsoDate,
  parseBrDate,
  parseIsoDate,
} from "../src/lib/date";

describe("Date Picker utilities", () => {
  it("converte datas entre ISO e o formato brasileiro", () => {
    expect(formatBrDate("2026-08-16")).toBe("16/08/2026");
    expect(formatIsoDate(parseBrDate("16/08/2026"))).toBe("2026-08-16");
  });

  it("rejeita datas inexistentes e formatos incompletos", () => {
    expect(parseBrDate("31/02/2026")).toBeNull();
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseBrDate("16-08-2026")).toBeNull();
  });

  it("gera uma grade completa de 42 dias para o mês visível", () => {
    const days = createCalendarDays(new Date(2026, 7, 1));
    expect(days).toHaveLength(42);
    expect(days.some(({ date }) => formatIsoDate(date) === "2026-08-16")).toBe(true);
  });
});
