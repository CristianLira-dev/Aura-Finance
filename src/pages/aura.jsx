import { useState } from "react";
import Sidebar from "../components/Sidebar/Sidebar";
import FloatingButton from "../components/FloatingButton/FloatingButton";
import TransactionModal from "../components/TransactionModal/TransactionModal";
import Dashboard from "../components/Dashboard/Dashboard";
import ExpensesChart from "../components/ExpensesChart/ExpensesChart";
import IncomeChart from "../components/IncomeChart/IncomeChart";
import EvolutionChart from "../components/EvolutionChart/EvolutionChart";
import styles from "./aura.module.css";

function Aura() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [transactions, setTransactions] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);

  const handleAddTransaction = (newTransaction) => {
    setTransactions((currentTransactions) => [
      ...currentTransactions,
      newTransaction,
    ]);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard transactions={transactions} />;
      case "expenses":
        return <ExpensesChart transactions={transactions} />;
      case "income":
        return <IncomeChart transactions={transactions} />;
      case "categories":
        return <ExpensesChart transactions={transactions} />;
      case "evolution":
        return <EvolutionChart transactions={transactions} />;
      default:
        return <Dashboard transactions={transactions} />;
    }
  };

  return (
    <div className={styles.app}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className={styles.mainContent}>{renderContent()}</main>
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
