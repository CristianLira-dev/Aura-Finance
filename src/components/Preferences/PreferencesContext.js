import { createContext, useContext } from "react";

export const DEFAULT_MOVEMENT_COLORS = {
  expense: "#e67872",
  income: "#3ecf8e",
  investment: "#75aaf9",
  transfer: "#bda7ff",
  other: "#94a3b8",
};

export const DEFAULT_PREFERENCES = {
  fontScale: 1,
  movementColors: DEFAULT_MOVEMENT_COLORS,
};

export const PreferencesContext = createContext(null);

export function withAlpha(hex, alpha) {
  const normalized = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return hex;
  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences deve ser usado dentro de PreferencesProvider");
  return context;
}
