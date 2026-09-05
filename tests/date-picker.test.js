import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createCalendarDays,
  formatBrDate,
  formatBrMonth,
  formatIsoDate,
  formatIsoMonth,
  parseBrDate,
  parseBrMonth,
  parseIsoDate,
  parseIsoMonth,
} from "../src/lib/date";
import { calculateDatePickerPosition } from "../src/components/DatePicker/position";

describe("Date Picker utilities", () => {
  it("converte datas entre ISO e o formato brasileiro", () => {
    expect(formatBrDate("2026-08-16")).toBe("16/08/2026");
    expect(formatIsoDate(parseBrDate("16/08/2026"))).toBe("2026-08-16");
  });

  it("converte meses entre ISO e o formato brasileiro", () => {
    expect(formatBrMonth("2026-09")).toBe("09/2026");
    expect(formatIsoMonth(parseBrMonth("09/2026"))).toBe("2026-09");
    expect(parseIsoMonth("2026-13")).toBeNull();
    expect(parseBrMonth("00/2026")).toBeNull();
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

  it("mantém o calendário abaixo quando há espaço suficiente", () => {
    const position = calculateDatePickerPosition(
      { top: 120, bottom: 164, left: 24, width: 220 },
      { height: 330 },
      { width: 390, height: 800 },
    );

    expect(position.placement).toBe("below");
    expect(position.top).toBe(172);
    expect(position.left).toBe(24);
    expect(position.top + 330).toBeLessThanOrEqual(788);
  });

  it("abre acima quando o campo está próximo ao fim da tela", () => {
    const position = calculateDatePickerPosition(
      { top: 680, bottom: 724, left: 64, width: 240 },
      { height: 330 },
      { width: 390, height: 800 },
    );

    expect(position.placement).toBe("above");
    expect(position.top).toBe(342);
    expect(position.top + 330).toBeLessThanOrEqual(788);
  });

  it("ajusta a posição horizontal e a altura disponível em telas estreitas", () => {
    const position = calculateDatePickerPosition(
      { top: 320, bottom: 364, left: 350, width: 80 },
      { height: 420 },
      { width: 360, height: 420 },
    );

    expect(position.left).toBe(62);
    expect(position.width).toBe(286);
    expect(position.maxHeight).toBe(396);
    expect(position.placement).toBe("below");
    expect(position.top).toBe(12);
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(408);
  });

  it("usa o DatePicker customizado no campo de mês de início", () => {
    const modalPath = fileURLToPath(new URL("../src/components/TransactionModal/TransactionModal.jsx", import.meta.url));
    const source = fs.readFileSync(modalPath, "utf8");
    const monthFieldIndex = source.indexOf('id="transaction-reference-month"');

    expect(monthFieldIndex).toBeGreaterThan(-1);
    expect(source.slice(monthFieldIndex, monthFieldIndex + 400)).toContain('selectionMode="month"');
    expect(source).not.toContain('type="month"');
  });
});
