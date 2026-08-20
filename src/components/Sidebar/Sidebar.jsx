import { useState } from "react";
import {
  FaHome,
  FaMoneyBillWave,
  FaWallet,
  FaChartPie,
  FaCalendarAlt,
  FaPiggyBank,
  FaFileAlt,
  FaCloudUploadAlt,
  FaChevronLeft,
  FaChevronRight,
  FaSignOutAlt,
  FaEllipsisH,
  FaUsers,
} from "react-icons/fa";
import ThemeToggle from "../Theme/ThemeToggle";
import SidebarSettings, { ProfileSummary } from "../SidebarSettings/SidebarSettings";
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
  { id: "joint-accounts", label: "Conta conjunta", icon: <FaUsers /> },
];

const mobileItems = [
  { id: "dashboard", label: "Início", icon: <FaHome /> },
  { id: "statement", label: "Transações", icon: <FaFileAlt /> },
  { id: "investments", label: "Planejamento", icon: <FaPiggyBank /> },
  { id: "evolution", label: "Relatórios", icon: <FaChartPie /> },
  { id: "settings", label: "Mais", icon: <FaEllipsisH /> },
];

function Sidebar({ activeTab, setActiveTab, onLogout, isCollapsed = false, onToggleCollapse, onOpenJointAccounts }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profile, setProfile] = useState(() => ({
    name: localStorage.getItem("authName") || "Usuário Aura",
    email: localStorage.getItem("authEmail") || "Sua conta financeira",
    avatar: localStorage.getItem("auraFinance.avatar") || "",
  }));
  const collapseLabel = isCollapsed ? "Expandir menu lateral" : "Recolher menu lateral";

  const handleSaveProfile = (nextProfile) => {
    setProfile(nextProfile);
    localStorage.setItem("authName", nextProfile.name);
    localStorage.setItem("authEmail", nextProfile.email);
    if (nextProfile.avatar) localStorage.setItem("auraFinance.avatar", nextProfile.avatar);
    else localStorage.removeItem("auraFinance.avatar");
    setSettingsOpen(false);
  };

  return (
    <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}>
      <div className={styles.logo}>
        <h2>Aura</h2>
        <button
          type="button"
          className={styles.collapseButton}
          onClick={onToggleCollapse}
          aria-label={collapseLabel}
          aria-expanded={!isCollapsed}
          title={collapseLabel}
        >
          {isCollapsed ? <FaChevronLeft aria-hidden="true" /> : <FaChevronRight aria-hidden="true" />}
        </button>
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
      <nav className={styles.mobileNav} aria-label="Navegação principal móvel">
        {mobileItems.map((item) => {
          const isSettings = item.id === "settings";
          const isActive = isSettings ? settingsOpen : activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={isActive ? styles.mobileNavItemActive : styles.mobileNavItem}
              onClick={() => (isSettings ? setSettingsOpen(true) : setActiveTab(item.id))}
              aria-label={isSettings ? "Abrir mais opções" : item.label}
              aria-current={isActive && !isSettings ? "page" : undefined}
            >
              <span className={styles.mobileNavIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <section className={styles.sectionControlsProfile}>

      <ProfileSummary profile={profile} collapsed={isCollapsed} onOpenSettings={() => setSettingsOpen(true)} />
      <div className={styles.sidebarControls}>
        <ThemeToggle compact={isCollapsed} />
        <button
          type="button"
          className={styles.logoutButton}
          onClick={onLogout}
          aria-label="Sair do sistema"
          title="Sair do sistema"
        >
          <FaSignOutAlt aria-hidden="true" />
          <span>Sair do sistema</span>
        </button>
      </div>
      <SidebarSettings
        isOpen={settingsOpen}
        profile={profile}
        onClose={() => setSettingsOpen(false)}
        onSaveProfile={handleSaveProfile}
        onOpenJointAccounts={() => {
          setSettingsOpen(false);
          onOpenJointAccounts?.();
        }}
      />
      </section>
    </aside>
  );
}
export default Sidebar;
