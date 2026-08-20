import { useEffect, useState } from "react";
<<<<<<< HEAD
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar/Sidebar";
import FloatingButton from "../components/FloatingButton/FloatingButton";
import TransactionModal from "../components/TransactionModal/TransactionModal";
import Dashboard from "../components/Dashboard/Dashboard";
import ExpensesChart from "../components/ExpensesChart/ExpensesChart";
import IncomeChart from "../components/IncomeChart/IncomeChart";
import EvolutionChart from "../components/EvolutionChart/EvolutionChart";
import InvestmentBoxes from "../components/InvestmentBoxes/InvestmentBoxes";
import StatementExport from "../components/StatementExport/StatementExport";
import StatementImport from "../components/StatementImport/StatementImport";
=======
import { Outlet, useNavigate, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar/Sidebar";
import FloatingButton from "../components/FloatingButton/FloatingButton";
import TransactionModal from "../components/TransactionModal/TransactionModal";
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
import { useFeedback } from "../components/Feedback/FeedbackContext";
import styles from "./aura.module.css";
import { getApiBase } from "../lib/apiBase";

function Aura() {
  const navigate = useNavigate();
  const { confirm, notify } = useFeedback();
  const { recordType, id } = useParams();
<<<<<<< HEAD
  const [activeTab, setActiveTab] = useState("dashboard");
=======
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => localStorage.getItem("auraFinance.sidebarCollapsed") === "true");
  const [transactions, setTransactions] = useState([]);
  const [scheduledTransactions, setScheduledTransactions] = useState([]);
  const [investmentBoxes, setInvestmentBoxes] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("auraFinance.sidebarCollapsed", String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);
  const editingTransaction = recordType === "agendamento"
    ? scheduledTransactions.find((transaction) => String(transaction.id) === id)
    : recordType === "transacao"
      ? transactions.find((transaction) => String(transaction.id) === id)
      : null;

  const closeEditRoute = () => navigate("/aura", { replace: true });
  const openEditRoute = (transaction, type) => {
    navigate(`/aura/editar/${type}/${transaction.id}`);
  };

  const getAuthToken = () => localStorage.getItem("authToken");
  const API_BASE = getApiBase();

  const authFetch = async (path, options = {}) => {
    const token = getAuthToken();
    if (!token) throw new Error("Usuário não autenticado.");

    const headers = {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
<<<<<<< HEAD
    };

    return fetch(API_BASE + path, { ...options, headers });
=======
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
    };

    const url = new URL(API_BASE + path, window.location.origin);
    url.searchParams.set("_t", String(Date.now()));
    return fetch(url.toString(), { ...options, headers, cache: "no-store" });
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  };

  const checkEmailVerification = async () => {
    const response = await authFetch("/api/auth/verification-status");
    if (response.status === 428) {
      const data = await response.json();
      navigate(`/verify-email?email_client=${encodeURIComponent(data.verificationEmail || localStorage.getItem("authEmail") || "")}&purpose=periodic&return_to=/aura`, { replace: true });
      return true;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Não foi possível validar o e-mail.");
    }
    return false;
  };

  const handleLogout = async () => {
    const approved = await confirm({
      title: "Sair do Aura Finance?",
      message: "Sua sessão será encerrada neste dispositivo. Você poderá entrar novamente quando quiser.",
      confirmLabel: "Sair do sistema",
    });
    if (!approved) return;

    localStorage.removeItem("authToken");
    localStorage.removeItem("authName");
    localStorage.removeItem("authEmail");
    localStorage.removeItem("auraFinance.avatar");
    notify({
      title: "Sessão encerrada",
      message: "Você saiu do Aura Finance com segurança.",
      variant: "success",
    });
    navigate("/", { replace: true });
  };

  const readJsonOrError = async (response, fallbackMessage) => {
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || fallbackMessage);
    return payload;
  };

  const fetchTransactions = async () => {
    const response = await authFetch("/api/transactions");
    const data = await readJsonOrError(response, "Falha ao carregar transações.");
    setTransactions(data);
  };

  const fetchScheduledTransactions = async () => {
    const response = await authFetch("/api/scheduled-transactions");
    const data = await readJsonOrError(response, "Falha ao carregar agendamentos.");
    setScheduledTransactions(data);
  };

  const fetchInvestmentBoxes = async () => {
    const response = await authFetch("/api/investment-boxes");
    const data = await readJsonOrError(response, "Falha ao carregar caixinhas de investimento.");
    setInvestmentBoxes(data);
  };

  const fetchActivityLog = async () => {
    const response = await authFetch("/api/activity-logs");
    const data = await readJsonOrError(response, "Falha ao carregar o histórico de atividades.");
    setActivityLog(data);
  };

  useEffect(() => {
    if (!getAuthToken()) return;

    checkEmailVerification()
      .then((required) => {
        if (required) return null;
        return Promise.all([
          fetchTransactions(),
          fetchScheduledTransactions(),
          fetchInvestmentBoxes(),
          fetchActivityLog(),
        ]);
      })
      .catch((error) => console.error(error));
    // A carga inicial é intencionalmente executada apenas ao montar o painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return undefined;
    const interval = window.setInterval(() => {
      checkEmailVerification().catch((error) => console.error(error));
    }, 6 * 60 * 60 * 1000);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalExpense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalInvested = investmentBoxes
    .filter((box) => box.active)
    .reduce((total, box) => total + box.amount, 0)
    + transactions
      .filter((transaction) => transaction.type === "investment")
      .reduce((total, transaction) => total + transaction.amount, 0);
  const availableBalance = totalIncome - totalExpense - totalInvested;

  const handleAddTransaction = async (newTransaction) => {
    const response = await authFetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTransaction),
    });
    await readJsonOrError(response, "Erro ao salvar transação.");
    await fetchTransactions();
  };

  const handleAddScheduledTransaction = async (newScheduled) => {
    const response = await authFetch("/api/scheduled-transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newScheduled),
    });
    await readJsonOrError(response, "Erro ao salvar agendamento.");
    await fetchScheduledTransactions();
  };

  const handleUpdateScheduledTransaction = async (id, scheduledData) => {
    const response = await authFetch(`/api/scheduled-transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scheduledData),
    });
    const payload = await readJsonOrError(response, "Erro ao atualizar agendamento.");
    await fetchScheduledTransactions();
    return payload;
  };

  const handleCreateBox = async ({ name, cdiPercent }) => {
    const response = await authFetch("/api/investment-boxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, cdiPercent }),
    });
    await readJsonOrError(response, "Erro ao criar caixinha.");
    await Promise.all([fetchInvestmentBoxes(), fetchActivityLog()]);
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
      await readJsonOrError(response, "Erro ao transferir para caixinha.");
      await Promise.all([fetchInvestmentBoxes(), fetchActivityLog()]);
      return { success: true };
    } catch (error) {
      console.error(error);
      return { error: error.message || "Erro ao transferir para a caixinha." };
    }
  };

  const handleImportPreview = async ({ content, format }) => {
    const response = await authFetch("/api/statement/import/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, format }),
    });
    return readJsonOrError(response, "Não foi possível analisar o extrato.");
  };

  const handleImportConfirm = async ({ transactions: importedTransactions }) => {
    const response = await authFetch("/api/statement/import/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactions: importedTransactions }),
    });
    const result = await readJsonOrError(response, "Não foi possível importar o extrato.");
    await Promise.all([fetchTransactions(), fetchActivityLog()]);
    return result;
  };

  const handleExportStatement = async ({ format, from, to }) => {
    const response = await authFetch(`/api/statement/export/${format}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "Erro ao gerar o extrato.");
    }

    const blob = await response.blob();
    const contentDisposition = response.headers.get("Content-Disposition") || "";
    const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    const filename = filenameMatch?.[1] || `aura-extrato-${from}-${to}.${format}`;
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const handleDeleteTransaction = async (id) => {
    const response = await authFetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "Erro ao excluir transação.");
    }
    await fetchTransactions();
  };

  const handleUpdateTransaction = async (id, transactionData) => {
    const response = await authFetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(transactionData),
    });
    const payload = await readJsonOrError(response, "Erro ao atualizar transação.");
    await fetchTransactions();
    return payload;
  };

<<<<<<< HEAD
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
            onUpdateTransaction={handleUpdateTransaction}
            onUpdateScheduledTransaction={handleUpdateScheduledTransaction}
            onEditTransaction={openEditRoute}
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
      case "statement":
        return <StatementExport onExport={handleExportStatement} />;
      case "import-statement":
        return <StatementImport onPreview={handleImportPreview} onConfirm={handleImportConfirm} />;
      default:
        return (
          <Dashboard
            transactions={transactions}
            activityLog={activityLog}
            totalInvested={totalInvested}
            scheduledTransactions={scheduledTransactions}
            onDeleteTransaction={handleDeleteTransaction}
            onUpdateTransaction={handleUpdateTransaction}
            onUpdateScheduledTransaction={handleUpdateScheduledTransaction}
            onEditTransaction={openEditRoute}
          />
        );
    }
=======
  const dashboardProps = {
    transactions,
    activityLog,
    totalInvested,
    scheduledTransactions,
    onDeleteTransaction: handleDeleteTransaction,
    onUpdateTransaction: handleUpdateTransaction,
    onUpdateScheduledTransaction: handleUpdateScheduledTransaction,
    onEditTransaction: openEditRoute,
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  };

  return (
    <div className={`${styles.app} ${isSidebarCollapsed ? styles.sidebarCollapsed : ""}`}>
      <Sidebar
<<<<<<< HEAD
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((current) => !current)}
      />
      <main className={styles.mainContent}>{renderContent()}</main>
=======
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((current) => !current)}
        onOpenJointAccounts={() => navigate("/aura/contaconjunta")}
      />
      <main className={styles.mainContent}>
        <Outlet context={{
          authFetch,
          transactions,
          scheduledTransactions,
          investmentBoxes,
          activityLog,
          availableBalance,
          dashboardProps,
          openTransactionModal: () => setModalOpen(true),
          onEditTransaction: openEditRoute,
          onDeleteTransaction: handleDeleteTransaction,
          onUpdateTransaction: handleUpdateTransaction,
          onUpdateScheduledTransaction: handleUpdateScheduledTransaction,
          onCreateBox: handleCreateBox,
          onTransfer: handleTransferToBox,
          onImportPreview: handleImportPreview,
          onImportConfirm: handleImportConfirm,
          onExportStatement: handleExportStatement,
        }} />
      </main>
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
      <FloatingButton onClick={() => setModalOpen(true)} />
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        onAddTransaction={handleAddTransaction}
        onAddScheduledTransaction={handleAddScheduledTransaction}
      />
      <TransactionModal
        isOpen={Boolean(editingTransaction)}
        onClose={closeEditRoute}
        onUpdateTransaction={recordType === "transacao" ? handleUpdateTransaction : undefined}
        onUpdateScheduledTransaction={recordType === "agendamento" ? handleUpdateScheduledTransaction : undefined}
        transaction={editingTransaction}
      />
    </div>
  );
}

export default Aura;
