import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./ThemeContext";

const STORAGE_KEY = "auraFinance.theme";
const THEMES = { light: "light", dark: "dark" };

function getInitialTheme() {
  if (typeof window === "undefined") return THEMES.dark;
  const storedTheme = window.localStorage.getItem(STORAGE_KEY);
  if (storedTheme === THEMES.light || storedTheme === THEMES.dark) return storedTheme;
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? THEMES.light : THEMES.dark;
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => current === THEMES.dark ? THEMES.light : THEMES.dark);
  }, []);

  const value = useMemo(() => ({
    theme,
    isDark: theme === THEMES.dark,
    toggleTheme,
  }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
