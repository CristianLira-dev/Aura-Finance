import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar/Sidebar";
import FloatingButton from "../components/FloatingButton/FloatingButton";
import TransactionModal from "../components/TransactionModal/TransactionModal";
import Dashboard from "../components/Dashboard/Dashboard";
import ExpensesChart from "../components/ExpensesChart/ExpensesChart";
import IncomeChart from "../components/IncomeChart/IncomeChart";
import EvolutionChart from "../components/EvolutionChart/EvolutionChart";
import InvestmentBoxes from "../components/InvestmentBoxes/InvestmentBoxes";
import styles from "./aura.module.css";

function Aura() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [transactions, setTransactions] = useState([]);
  const [scheduledTransactions, setScheduledTransactions] = useState([]);
  const [investmentBoxes, setInvestmentBoxes] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);

  const getAuthToken = () => localStorage.getItem("authToken");

  const API_BASE = import.meta.env.VITE_API_URL || "";

  // debug: show resolved API base at runtime
  console.log("[aura] API_BASE:", API_BASE);

  const authFetch = async (path, options = {}) => {
    const token = getAuthToken();
    if (!token) throw new Error("Usuário não autenticado.");
    const headers = { ...(options.headers || {}), Authorization: `Bearer ${token}` };
    return fetch(API_BASE + path, { ...options, headers });
  };

  const fetchTransactions = async () => {
    try {
      const response = await authFetch("/api/transactions");
      if (!response.ok) throw new Error("Falha ao carregar transações.");
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchScheduledTransactions = async () => {
    try {
      const response = await authFetch("/api/scheduled-transactions");
      if (!response.ok) throw new Error("Falha ao carregar agendados.");
      const data = await response.json();
      setScheduledTransactions(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchInvestmentBoxes = async () => {
    try {
      const response = await authFetch("/api/investment-boxes");
      if (!response.ok) throw new Error("Falha ao carregar caixinhas de investimento.");
      const data = await response.json();
      setInvestmentBoxes(data.map((box) => ({ ...box, active: true })));
    } catch (error) {
      console.error(error);
    }
  };

  const formatISODate = (date) => date.toISOString().split("T")[0];

  const addOneMonth = (dateString) => {
    const dateObject = new Date(`${dateString}T00:00:00`);
    const day = dateObject.getDate();

    dateObject.setMonth(dateObject.getMonth() + 1);
    if (dateObject.getDate() !== day) {
      dateObject.setDate(0);
    }

    return formatISODate(dateObject);
  };

  const handleAddTransaction = async (newTransaction) => {
    try {
      const response = await authFetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTransaction),
      });
      if (!response.ok) throw new Error("Erro ao salvar transação.");
      const saved = await response.json();
      setTransactions((currentTransactions) => [...currentTransactions, saved]);
    } catch (error) {
      console.error(error);
      setTransactions((currentTransactions) => [
        ...currentTransactions,
        { ...newTransaction, createdAt: new Date().toISOString() },
      ]);
    }
  };

  const handleAddScheduledTransaction = async (newScheduled) => {
    try {
      const response = await authFetch("/api/scheduled-transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newScheduled),
      });
      if (!response.ok) throw new Error("Erro ao salvar agendamento.");
      await response.json();
      fetchScheduledTransactions();
    } catch (error) {
      console.error(error);
      setScheduledTransactions((currentScheduled) => [
        ...currentScheduled,
        { ...newScheduled, id: crypto.randomUUID() },
      ]);
    }
  };

  useEffect(() => {
    if (getAuthToken()) {
      fetchTransactions();
      fetchScheduledTransactions();
      fetchInvestmentBoxes();
    }
  }, []);

  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalExpense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalInvested = investmentBoxes
    .filter((box) => box.active)
    .reduce((total, box) => total + box.amount, 0);
  const availableBalance = totalIncome - totalExpense - totalInvested;

  const handleCreateBox = async ({ name, cdiPercent }) => {
    try {
      const response = await authFetch("/api/investment-boxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, cdiPercent }),
      });
      if (!response.ok) throw new Error("Erro ao criar caixinha.");
      const saved = await response.json();
      setInvestmentBoxes((boxes) => [...boxes, { ...saved, active: true }]);
      setActivityLog((events) => [
        ...events,
        {
          id: crypto.randomUUID(),
          type: "box-created",
          description: name,
          category: "Caixinha criada",
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (error) {
      console.error(error);
      const id = crypto.randomUUID();
      setInvestmentBoxes((boxes) => [
        ...boxes,
        { id, name, amount: 0, cdiPercent, active: true },
      ]);
    }
  };

  const handleTransferToBox = async ({ boxId, amount }) => {
    if (amount > availableBalance) {
      return { error: "O valor informado é maior que o saldo disponível." };
    }

    try {
      const response = await authFetch(`/api/investment-boxes/${boxId}/transfer`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      if (!response.ok) throw new Error("Erro ao transferir para caixinha.");
      const updated = await response.json();
      setInvestmentBoxes((boxes) =>
        boxes.map((box) =>
          box.id === boxId ? { ...box, amount: updated.amount } : box,
        ),
      );
      const box = investmentBoxes.find((item) => item.id === boxId);
      setActivityLog((events) => [
        ...events,
        {
          id: crypto.randomUUID(),
          type: "investment-transfer",
          description: `Aporte em ${box?.name || "caixinha"}`,
          category: "Transferência para investimento",
          amount,
          createdAt: new Date().toISOString(),
        },
      ]);
      return { success: true };
    } catch (error) {
      console.error(error);
      return { error: "Erro ao transferir para a caixinha." };
    }
  };

  const handleDeleteTransaction = async (id) => {
    try {
      const response = await authFetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Erro ao excluir transação.");
      setTransactions((current) => current.filter((t) => t.id !== id));
    } catch (error) {
      console.error(error);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard
            transactions={transactions}
            activityLog={activityLog}
            totalInvested={totalInvested}
            scheduledTransactions={scheduledTransactions}
            onDeleteTransaction={handleDeleteTransaction}
          />
        );
      case "investments":
        return (
          <InvestmentBoxes
            boxes={investmentBoxes}
            availableBalance={availableBalance}
            onCreateBox={handleCreateBox}
            onTransfer={handleTransferToBox}
          />
        );
      case "expenses":
        return <ExpensesChart transactions={transactions} />;
      case "income":
        return <IncomeChart transactions={transactions} />;
      case "categories":
        return <ExpensesChart transactions={transactions} />;
      case "evolution":
        return <EvolutionChart transactions={transactions} />;
      default:
        return <Dashboard transactions={transactions} activityLog={activityLog} onDeleteTransaction={handleDeleteTransaction} />;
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
        onAddScheduledTransaction={handleAddScheduledTransaction}
      />
    </div>
  );
}

export default Aura;
