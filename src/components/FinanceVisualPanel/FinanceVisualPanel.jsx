import { FaArrowTrendUp, FaChartLine, FaShieldHalved, FaWallet } from "react-icons/fa6";
import styles from "./FinanceVisualPanel.module.css";

const visualCopy = {
  login: {
    eyebrow: "CONTROLE QUE ACOMPANHA VOCÊ",
    title: "Seu dinheiro,\ncom mais clareza.",
    description: "Organize escolhas, acompanhe o que importa e transforme informação em tranquilidade.",
  },
  records: {
    eyebrow: "NOVA MOVIMENTAÇÃO",
    title: "Cada registro\nconstrói seu plano.",
    description: "Lance sua movimentação com contexto e mantenha sua vida financeira pronta para a próxima decisão.",
  },
};

const chartPoints = "0,111 36,96 72,103 108,76 144,83 180,56 216,63 252,38 288,46 324,18";

function FinanceVisualPanel({ mode = "login", compact = false }) {
  const copy = visualCopy[mode] || visualCopy.login;

  return (
    <aside className={`${styles.visualPanel} ${compact ? styles.compactVisualPanel : ""}`} aria-label="Apresentação do AuraFinance">
      <div className={styles.visualOrb} aria-hidden="true" />
      <div className={styles.visualHeader}>
        <span className={styles.visualBrand}><span className={styles.visualMark}>A</span>AuraFinance</span>
        <span className={styles.status}><span /> Dados organizados</span>
      </div>

<<<<<<< HEAD
      <div className={styles.visualContent}>
=======
      <div className={`${styles.visualContent} ${mode === "login" ? styles.loginVisualContent : ""}`}>
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
        <p className={styles.eyebrow}>{copy.eyebrow}</p>
        <h1>{copy.title.split("\n").map((line) => <span key={line}>{line}</span>)}</h1>
        <p className={styles.description}>{copy.description}</p>
      </div>

      <div className={styles.visualDashboard} aria-hidden="true">
        <div className={styles.dashboardTopline}>
          <div>
            <span className={styles.dashboardLabel}>Saldo projetado</span>
            <strong>R$ 8.420,00</strong>
          </div>
          <span className={styles.positive}><FaArrowTrendUp /> +12,8%</span>
        </div>
        <div className={styles.chartArea}>
          <svg viewBox="0 0 324 126" role="presentation" preserveAspectRatio="none">
            <polygon points={`0,126 ${chartPoints} 324,126`} fill="rgba(62, 207, 142, .08)" />
            <polyline points={chartPoints} fill="none" stroke="#3ecf8e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="324" cy="18" r="5" fill="#3ecf8e" />
          </svg>
          <div className={styles.chartLabels}><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span></div>
        </div>
        <div className={styles.dashboardBottom}>
          <div className={styles.miniMetric}><span><FaWallet /> Economia</span><strong>R$ 1.240</strong></div>
          <div className={styles.miniMetric}><span><FaChartLine /> Evolução</span><strong>+18,4%</strong></div>
          <div className={styles.miniMetric}><span><FaShieldHalved /> Segurança</span><strong>Estável</strong></div>
        </div>
      </div>

      <div className={styles.visualFooter}>
        <span>Planeje com intenção.</span>
        <span>01 / AURA</span>
      </div>
    </aside>
  );
}

export default FinanceVisualPanel;
