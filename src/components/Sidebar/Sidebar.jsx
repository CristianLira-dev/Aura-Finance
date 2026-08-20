import { useState } from "react";
<<<<<<< HEAD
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
=======
import { useLocation, useNavigate } from "react-router-dom";
import {
  FaChartLine,
  FaChartPie,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaCloudUploadAlt,
  FaEllipsisH,
  FaFileAlt,
  FaHome,
  FaMoneyBillWave,
  FaPiggyBank,
  FaSignOutAlt,
  FaUsers,
  FaWallet,
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
} from "react-icons/fa";
import ThemeToggle from "../Theme/ThemeToggle";
import SidebarSettings, { ProfileSummary } from "../SidebarSettings/SidebarSettings";
import styles from "./Sidebar.module.css";
<<<<<<< HEAD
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

const mobileItems = [
  { id: "dashboard", label: "Início", icon: <FaHome /> },
  { id: "statement", label: "Transações", icon: <FaFileAlt /> },
  { id: "investments", label: "Planejamento", icon: <FaPiggyBank /> },
  { id: "evolution", label: "Relatórios", icon: <FaChartPie /> },
  { id: "settings", label: "Mais", icon: <FaEllipsisH /> },
];

function Sidebar({ activeTab, setActiveTab, onLogout, isCollapsed = false, onToggleCollapse }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
=======

const menuItems = [
  { id: "dashboard", label: "Resumo", path: "/aura", icon: <FaHome /> },
  { id: "records", label: "Registros", path: "/aura/registros", icon: <FaFileAlt /> },
  { id: "expenses", label: "Despesas", path: "/aura/despesas", icon: <FaMoneyBillWave /> },
  { id: "income", label: "Receitas", path: "/aura/receitas", icon: <FaWallet /> },
  { id: "invest", label: "Investimentos", path: "/aura/invest", icon: <FaChartLine /> },
  { id: "boxinvest", label: "BoxInvest", path: "/aura/boxinvest", icon: <FaPiggyBank /> },
  { id: "joint-account", label: "Conta conjunta", path: "/aura/contaconjunta", icon: <FaUsers />, children: [
    { id: "joint-overview", label: "Visão geral", path: "/aura/contaconjunta" },
    { id: "joint-members", label: "Membros", path: "/aura/contaconjunta/membros" },
    { id: "joint-transactions", label: "Movimentações", path: "/aura/contaconjunta/movimentacoes" },
    { id: "joint-investments", label: "Investimentos", path: "/aura/contaconjunta/investimentos" },
  ] },
  { id: "evolution", label: "Evolução", path: "/aura/evolucao", icon: <FaChartPie /> },
  { id: "statement", label: "Extrato", path: "/aura/extrato", icon: <FaFileAlt /> },
  { id: "import-statement", label: "Importar extrato", path: "/aura/importar-extrato", icon: <FaCloudUploadAlt /> },
];

const mobileItems = [
  { id: "dashboard", label: "Início", path: "/aura", icon: <FaHome /> },
  { id: "records", label: "Registros", path: "/aura/registros", icon: <FaFileAlt /> },
  { id: "boxinvest", label: "Planejamento", path: "/aura/boxinvest", icon: <FaPiggyBank /> },
  { id: "evolution", label: "Relatórios", path: "/aura/evolucao", icon: <FaChartPie /> },
  { id: "settings", label: "Mais", icon: <FaEllipsisH /> },
];

function isRouteActive(pathname, path) {
  if (path === "/aura") return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}

function Sidebar({ onLogout, isCollapsed = false, onToggleCollapse, onOpenJointAccounts }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [jointMenuOpen, setJointMenuOpen] = useState(() => location.pathname.startsWith("/aura/contaconjunta"));
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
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

<<<<<<< HEAD
=======
  const handleNavigate = (path) => navigate(path);

>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  return (
    <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}>
      <div className={styles.logo}>
        <h2>Aura</h2>
<<<<<<< HEAD
        <button
          type="button"
          className={styles.collapseButton}
          onClick={onToggleCollapse}
          aria-label={collapseLabel}
          aria-expanded={!isCollapsed}
          title={collapseLabel}
        >
=======
        <button type="button" className={styles.collapseButton} onClick={onToggleCollapse} aria-label={collapseLabel} aria-expanded={!isCollapsed} title={collapseLabel}>
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
          {isCollapsed ? <FaChevronLeft aria-hidden="true" /> : <FaChevronRight aria-hidden="true" />}
        </button>
      </div>
      <ul className={styles.menu}>
<<<<<<< HEAD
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
=======
        {menuItems.map((item) => {
          const active = isRouteActive(location.pathname, item.path);
          const hasChildren = item.children?.length > 0;
          return (
            <li key={item.id} className={active ? styles.active : ""}>
              <div className={styles.menuItemRow}>
                <button type="button" className={styles.menuItemButton} onClick={() => handleNavigate(item.path)} aria-current={location.pathname === item.path ? "page" : undefined}>
                  <span className={styles.icon}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
                {hasChildren && !isCollapsed ? <button type="button" className={styles.submenuToggle} onClick={(event) => { event.stopPropagation(); setJointMenuOpen((open) => !open); }} aria-expanded={jointMenuOpen} aria-label={jointMenuOpen ? "Recolher opções de Conta conjunta" : "Expandir opções de Conta conjunta"} title={jointMenuOpen ? "Recolher opções" : "Expandir opções"}><FaChevronDown className={`${styles.submenuChevron} ${jointMenuOpen ? styles.submenuChevronOpen : ""}`} aria-hidden="true" /></button> : null}
              </div>
              {hasChildren && jointMenuOpen && !isCollapsed ? <ul className={styles.subMenu}>{item.children.map((child) => <li key={child.id} className={location.pathname === child.path ? styles.subMenuActive : ""}><button type="button" onClick={() => handleNavigate(child.path)}>{child.label}</button></li>)}</ul> : null}
            </li>
          );
        })}
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
      </ul>
      <nav className={styles.mobileNav} aria-label="Navegação principal móvel">
        {mobileItems.map((item) => {
          const isSettings = item.id === "settings";
<<<<<<< HEAD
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
=======
          const isActive = isSettings ? settingsOpen : isRouteActive(location.pathname, item.path);
          return (
            <button key={item.id} type="button" className={isActive ? styles.mobileNavItemActive : styles.mobileNavItem} onClick={() => (isSettings ? setSettingsOpen(true) : handleNavigate(item.path))} aria-label={isSettings ? "Abrir mais opções" : item.label} aria-current={isActive && !isSettings ? "page" : undefined}>
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
              <span className={styles.mobileNavIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <section className={styles.sectionControlsProfile}>
<<<<<<< HEAD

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
      />
=======
        <ProfileSummary profile={profile} collapsed={isCollapsed} onOpenSettings={() => setSettingsOpen(true)} />
        <div className={styles.sidebarControls}>
          <ThemeToggle compact={isCollapsed} />
          <button type="button" className={styles.logoutButton} onClick={onLogout} aria-label="Sair do sistema" title="Sair do sistema">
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
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
      </section>
    </aside>
  );
}
<<<<<<< HEAD
=======

>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
export default Sidebar;
