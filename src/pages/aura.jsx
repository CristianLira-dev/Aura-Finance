import React, { useState } from 'react';
import Sidebar from '../components/Sidebar/Sidebar';
import FloatingButton from '../components/FloatingButton/FloatingButton';
import TransactionModal from '../components/TransactionModal/TransactionModal';
import Dashboard from '../components/Dashboard/Dashboard';
import ExpensesChart from '../components/ExpensesChart/ExpensesChart';
import IncomeChart from '../components/IncomeChart/IncomeChart';
import EvolutionChart from '../components/EvolutionChart/EvolutionChart';

function Aura() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState([
    // Dados iniciais mockados
    { id: 1, type: 'income', amount: 3000, description: 'Salário', category: 'Trabalho', date: '2026-01-05' },
    { id: 2, type: 'expense', amount: 1200, description: 'Aluguel', category: 'Moradia', date: '2026-01-10' },
    { id: 3, type: 'expense', amount: 300, description: 'Supermercado', category: 'Alimentação', date: '2026-01-15' },
    { id: 4, type: 'income', amount: 500, description: 'Freelance', category: 'Trabalho', date: '2026-02-02' },
    { id: 5, type: 'expense', amount: 150, description: 'Cinema', category: 'Lazer', date: '2026-02-14' },
  ]);

  const [isModalOpen, setModalOpen] = useState(false);

  const handleAddTransaction = (newTransaction) => {
    setTransactions([...transactions, newTransaction]);
  };

  // Renderiza o conteúdo com base na aba ativa
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard transactions={transactions} />;
      case 'expenses':
        return <ExpensesChart transactions={transactions} />;
      case 'income':
        return <IncomeChart transactions={transactions} />;
      case 'categories':
        // Pode ser um gráfico combinado, mas vou reutilizar o de despesas
        return <ExpensesChart transactions={transactions} />;
      case 'evolution':
        return <EvolutionChart transactions={transactions} />;
      default:
        return <Dashboard transactions={transactions} />;
    }
  };

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="main-content">
        {renderContent()}
      </div>
      <FloatingButton onClick={() => setModalOpen(true)} />
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        onAddTransaction={handleAddTransaction}
      />
    </div>
  );
}

export default Aura;