import { describe, expect, it } from "vitest";
import {
  clampProgress,
  easeOutCubic,
  interpolateFromZero,
} from "../src/components/AnimatedNumber/AnimatedNumber";

describe("AnimatedNumber helpers", () => {
  it("mantém o progresso entre zero e um", () => {
    expect(clampProgress(-1)).toBe(0);
    expect(clampProgress(0.5)).toBe(0.5);
    expect(clampProgress(2)).toBe(1);
  });

  it("começa em zero e termina exatamente no valor final", () => {
    expect(interpolateFromZero(1250.5, 0)).toBe(0);
    expect(interpolateFromZero(1250.5, 1)).toBe(1250.5);
  });

  it("usa uma curva suave crescente durante a animação", () => {
    const start = easeOutCubic(0);
    const middle = easeOutCubic(0.5);
    const end = easeOutCubic(1);

    expect(start).toBe(0);
    expect(middle).toBeGreaterThan(start);
    expect(middle).toBeLessThan(end);
    expect(end).toBe(1);
  });
});
