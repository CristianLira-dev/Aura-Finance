import {
  FaHome,
  FaMoneyBillWave,
  FaWallet,
  FaChartPie,
  FaCalendarAlt,
  FaPiggyBank,
  FaFileAlt,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import { usePrivacy } from "../Privacy/PrivacyContext";
import ThemeToggle from "../Theme/ThemeToggle";
import styles from "./Sidebar.module.css";
const menuItems = [
  { id: "dashboard", label: "Resumo", icon: <FaHome /> },
  { id: "expenses", label: "Despesas", icon: <FaMoneyBillWave /> },
  { id: "income", label: "Receitas", icon: <FaWallet /> },
  { id: "investments", label: "Caixinhas", icon: <FaPiggyBank /> },
  { id: "categories", label: "Categorias", icon: <FaChartPie /> },
  { id: "evolution", label: "Evolução", icon: <FaCalendarAlt /> },
  { id: "statement", label: "Extrato", icon: <FaFileAlt /> },
];
function PrivacyToggle() {
  const { isPrivate, togglePrivacy } = usePrivacy();
  const label = isPrivate ? "Exibir valores" : "Ocultar valores";

  return (
    <button
      type="button"
      className={styles.privacyToggle}
      onClick={togglePrivacy}
      aria-pressed={isPrivate}
      aria-label={label}
      title={label}
    >
      <span className={styles.icon}>{isPrivate ? <FaEyeSlash /> : <FaEye />}</span>
      <span>{label}</span>
    </button>
  );
}

function Sidebar({ activeTab, setActiveTab }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.mark}>A</span>
        <h2>Aura</h2>
      </div>
      <ul className={styles.menu}>
        {menuItems.map((item) => (
          <li
            key={item.id}
            className={activeTab === item.id ? styles.active : ""}
            onClick={() => setActiveTab(item.id)}
          >
            <span className={styles.icon}>{item.icon}</span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
      <div className={styles.sidebarControls}>
        <PrivacyToggle />
        <ThemeToggle />
      </div>
    </aside>
  );
}
export default Sidebar;
