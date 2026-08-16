import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_MOVEMENT_COLORS,
  DEFAULT_PREFERENCES,
  PreferencesContext,
} from "./PreferencesContext";

const STORAGE_KEY = "auraFinance.preferences";
const MIN_FONT_SCALE = 0.9;
const MAX_FONT_SCALE = 1.15;
const FONT_SCALE_STEP = 0.05;
const COLOR_KEYS = Object.keys(DEFAULT_MOVEMENT_COLORS);

function clampFontScale(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return DEFAULT_PREFERENCES.fontScale;
  return Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, numericValue));
}

function isValidColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function sanitizePreferences(value) {
  const source = value && typeof value === "object" ? value : {};
  const sourceColors = source.movementColors && typeof source.movementColors === "object"
    ? source.movementColors
    : {};
  const movementColors = COLOR_KEYS.reduce((colors, key) => {
    colors[key] = isValidColor(sourceColors[key]) ? sourceColors[key] : DEFAULT_MOVEMENT_COLORS[key];
    return colors;
  }, {});

  return {
    fontScale: clampFontScale(source.fontScale),
    movementColors,
  };
}

function getInitialPreferences() {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    return sanitizePreferences(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}"));
  } catch {
    return sanitizePreferences(DEFAULT_PREFERENCES);
  }
}

function applyPreferences(preferences) {
  const root = document.documentElement;
  root.style.setProperty("--aura-font-scale", String(preferences.fontScale));
  Object.entries(preferences.movementColors).forEach(([key, color]) => {
    root.style.setProperty(`--color-movement-${key}`, color);
  });
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(getInitialPreferences);

  useEffect(() => {
    applyPreferences(preferences);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const updateFontScale = useCallback((nextScale) => {
    setPreferences((current) => ({
      ...current,
      fontScale: clampFontScale(nextScale),
    }));
  }, []);

  const increaseFontScale = useCallback(() => {
    updateFontScale(preferences.fontScale + FONT_SCALE_STEP);
  }, [preferences.fontScale, updateFontScale]);

  const decreaseFontScale = useCallback(() => {
    updateFontScale(preferences.fontScale - FONT_SCALE_STEP);
  }, [preferences.fontScale, updateFontScale]);

  const resetFontScale = useCallback(() => {
    updateFontScale(DEFAULT_PREFERENCES.fontScale);
  }, [updateFontScale]);

  const updateMovementColor = useCallback((key, color) => {
    if (!COLOR_KEYS.includes(key) || !isValidColor(color)) return;
    setPreferences((current) => ({
      ...current,
      movementColors: { ...current.movementColors, [key]: color },
    }));
  }, []);

  const resetMovementColors = useCallback(() => {
    setPreferences((current) => ({
      ...current,
      movementColors: { ...DEFAULT_MOVEMENT_COLORS },
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(sanitizePreferences(DEFAULT_PREFERENCES));
  }, []);

  const value = useMemo(() => ({
    preferences,
    movementColors: preferences.movementColors,
    minFontScale: MIN_FONT_SCALE,
    maxFontScale: MAX_FONT_SCALE,
    increaseFontScale,
    decreaseFontScale,
    resetFontScale,
    updateMovementColor,
    resetMovementColors,
    resetPreferences,
  }), [
    preferences,
    increaseFontScale,
    decreaseFontScale,
    resetFontScale,
    updateMovementColor,
    resetMovementColors,
    resetPreferences,
  ]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
