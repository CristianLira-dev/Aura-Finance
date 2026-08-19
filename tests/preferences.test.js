import { describe, expect, it } from "vitest";
import {
  DEFAULT_MOVEMENT_COLORS,
  DEFAULT_PREFERENCES,
  withAlpha,
} from "../src/components/Preferences/PreferencesContext";

describe("preferences", () => {
  it("exposes the Aura Finance movement color defaults", () => {
    expect(DEFAULT_MOVEMENT_COLORS).toEqual({
      expense: "#e67872",
      income: "#3ecf8e",
      investment: "#75aaf9",
      transfer: "#bda7ff",
      other: "#94a3b8",
    });
    expect(DEFAULT_PREFERENCES.fontScale).toBe(1);
  });

  it("converts hex colors to rgba for chart fills", () => {
    expect(withAlpha("#3ecf8e", 0.16)).toBe("rgba(62, 207, 142, 0.16)");
    expect(withAlpha("#FFFFFF", 0.5)).toBe("rgba(255, 255, 255, 0.5)");
  });

  it("keeps invalid colors unchanged for defensive rendering", () => {
    expect(withAlpha("not-a-color", 0.2)).toBe("not-a-color");
  });
});
