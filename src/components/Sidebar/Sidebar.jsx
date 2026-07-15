import React from 'react';
import { FaHome, FaMoneyBillWave, FaWallet, FaChartPie, FaCalendarAlt } from 'react-icons/fa';

const menuItems = [
  { id: 'dashboard', label: 'Resumo', icon: <FaHome /> },
  { id: 'expenses', label: 'Despesas', icon: <FaMoneyBillWave /> },
  { id: 'income', label: 'Receitas', icon: <FaWallet /> },
  { id: 'categories', label: 'Categorias', icon: <FaChartPie /> },
  { id: 'evolution', label: 'Evolução', icon: <FaCalendarAlt /> },
];

function Sidebar({ activeTab, setActiveTab }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h2>Finanças</h2>
      </div>
      <ul className="sidebar-menu">
        {menuItems.map((item) => (
          <li
            key={item.id}
            className={activeTab === item.id ? 'active' : ''}
            onClick={() => setActiveTab(item.id)}
          >
            <span className="icon">{item.icon}</span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Sidebar;