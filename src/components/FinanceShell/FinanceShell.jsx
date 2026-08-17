import { FaArrowLeft, FaArrowRight } from "react-icons/fa6";
import { Link } from "react-router-dom";
import ThemeToggle from "../Theme/ThemeToggle";
import FinanceVisualPanel from "../FinanceVisualPanel/FinanceVisualPanel";
import styles from "./FinanceShell.module.css";

function FinanceShell({ children, visualMode = "login", topActionLabel, topActionTo = "/", topActionIcon = "right" }) {
  return (
    <main className={styles.page}>
      <section className={styles.shell}>
        <FinanceVisualPanel mode={visualMode} />
        <section className={styles.formPanel}>
          <header className={styles.formHeader}>
            <Link to="/" className={styles.brand} aria-label="Voltar para a página inicial">
              <span className={styles.brandMark}>A</span>
              <span>AuraFinance</span>
            </Link>
            <div className={styles.headerActions}>
              <ThemeToggle compact />
              <Link to={topActionTo} className={styles.topAction}>
                <span>{topActionLabel}</span>
                {topActionIcon === "left" ? <FaArrowLeft aria-hidden="true" /> : <FaArrowRight aria-hidden="true" />}
              </Link>
            </div>
          </header>
          <div className={styles.formBody}>{children}</div>
        </section>
      </section>
    </main>
  );
}

export default FinanceShell;
