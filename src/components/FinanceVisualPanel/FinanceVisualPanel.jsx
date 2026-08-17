import styles from "./FinanceVisualPanel.module.css";

function FinanceVisualPanel() {
  return (
    <aside className={styles.visualPanel} aria-label="Prévia visual do AuraFinance">
      <div className={styles.visualOrb} aria-hidden="true" />
      <div className={styles.visualHeader}>
        <span className={styles.visualBrand}>
          <span className={styles.visualMark}>A</span>
          AuraFinance
        </span>
        <span className={styles.status}><span /> Dados organizados</span>
      </div>

      <figure className={styles.referenceVisual}>
        <img
          src="/assets/aura-mobile-dashboard.png"
          alt="Dashboard mobile do AuraFinance com saldo, receitas, despesas, economia e evolução financeira"
          loading="eager"
          decoding="async"
        />
      </figure>

      <div className={styles.visualFooter}>
        <span>Planeje com intenção.</span>
        <span>01 / AURA</span>
      </div>
    </aside>
  );
}

export default FinanceVisualPanel;
