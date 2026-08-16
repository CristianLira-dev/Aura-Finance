import {
  FaHome,
  FaMoneyBillWave,
  FaWallet,
  FaChartPie,
  FaCalendarAlt,
  FaPiggyBank,
  FaFileAlt,
  FaCloudUploadAlt,
  FaSignOutAlt,
} from "react-icons/fa";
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
  { id: "import-statement", label: "Importar extrato", icon: <FaCloudUploadAlt /> },
];

function Sidebar({ activeTab, setActiveTab, onLogout }) {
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
        <ThemeToggle />
        <button
          type="button"
          className={styles.logoutButton}
          onClick={onLogout}
          aria-label="Sair do sistema"
        >
          <FaSignOutAlt aria-hidden="true" />
          <span>Sair do sistema</span>
        </button>
      </div>
    </aside>
  );
}
export default Sidebar;
