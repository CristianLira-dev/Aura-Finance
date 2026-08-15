import { FaMoon, FaSun } from "react-icons/fa";
import { useTheme } from "./ThemeContext";
import styles from "./ThemeToggle.module.css";

function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();
  const nextTheme = isDark ? "claro" : "escuro";
  const label = `Ativar tema ${nextTheme}`;

  return (
    <button
      type="button"
      className={`${styles.toggle} ${compact ? styles.compact : ""}`}
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={!isDark}
      title={label}
    >
      <span className={styles.icon} aria-hidden="true">{isDark ? <FaSun /> : <FaMoon />}</span>
      {!compact && <span className={styles.label}>{isDark ? "Tema claro" : "Tema escuro"}</span>}
    </button>
  );
}

export default ThemeToggle;
