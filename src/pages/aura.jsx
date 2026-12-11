import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar/Sidebar";
import FloatingButton from "../components/FloatingButton/FloatingButton";
import TransactionModal from "../components/TransactionModal/TransactionModal";
import PwaInstallPrompt from "../components/PwaInstallPrompt/PwaInstallPrompt";
import { useFeedback } from "../components/Feedback/FeedbackContext";
import styles from "./aura.module.css";
import { getApiBase } from "../lib/apiBase";
import { clearRequestCache, fetchWithCache } from "../lib/requestCache";
import { translateErrorMessage } from "../lib/errorMessages";
import { createIdempotencyKey } from "../lib/idempotency";
import { inspectJwtAccessToken } from "../lib/authToken";
import { processScheduledTransactionsOnLogin } from "../lib/scheduledProcessing";
import { isFinanciallyEffectiveTransaction, SCHEDULE_MODE } from "../lib/transactions";
import {
  buildBalanceLimitMessage,
  exceedsOutgoingTransactionLimit,
  getOutgoingTransactionLimit,
} from "../lib/balanceLimit";

function Aura() {
  const location = useLocation();
  const navigate = useNavigate();
  const { confirm, notify } = useFeedback();
  const { recordType, id } = useParams();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => localStorage.getItem("auraFinance.sidebarCollapsed") === "true");
  const [transactions, setTransactions] = useState([]);
  const [scheduledTransactions, setScheduledTransactions] = useState([]);
  const [investmentBoxes, setInvestmentBoxes] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const sessionExpiryHandledRef = useRef(false);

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

  const getAuthToken = () => {
    const token = localStorage.getItem("authToken");
    return typeof token === "string" ? token.trim() : "";
  };
  const API_BASE = getApiBase();

  const handleExpiredSession = () => {
    if (sessionExpiryHandledRef.current) return;
    sessionExpiryHandledRef.current = true;
    clearRequestCache();
    localStorage.removeItem("authToken");
    navigate("/login", {
      replace: true,
      state: { from: { pathname: `${window.location.pathname}${window.location.search}` } },
    });
  };

  const authFetch = async (path, options = {}) => {
    const token = getAuthToken();
    if (!token) {
      localStorage.removeItem("authToken");
      throw new Error("Usuário não autenticado.");
    }

    const { forceRefresh = false, ...fetchOptions } = options;
    const method = String(fetchOptions.method || "GET").toUpperCase();
    const request = () => {
      const headers = new Headers(fetchOptions.headers || {});
      headers.set("Authorization", `Bearer ${token}`);
      headers.set("Cache-Control", "no-cache");
      headers.set("Pragma", "no-cache");

      const url = new URL(API_BASE + path, window.location.origin);
      url.searchParams.set("_t", String(Date.now()));

      return fetch(url.toString(), {
        ...fetchOptions,
        headers,
        credentials: "include",
        cache: "no-store",
      });
    };

    const responseWithSessionHandling = async () => {
      const response = await request();
      if (response.status === 401) handleExpiredSession();
      return response;
    };

    if (method !== "GET") return responseWithSessionHandling();
    const cacheScope = localStorage.getItem("authEmail") || "session";
    const response = await fetchWithCache(path, request, { force: forceRefresh, scope: cacheScope });
    if (response.status === 401) handleExpiredSession();
    return response;
  };

  const checkEmailVerification = async () => {
    const response = await authFetch("/api/auth/verification-status");
    if (response.status === 428) {
      const data = await response.json();
      const currentEmail = data.verificationEmail || localStorage.getItem("authEmail") || "";
      const tokenInspection = inspectJwtAccessToken(getAuthToken(), { minValiditySeconds: 15 });

      if (!tokenInspection.valid) {
        handleExpiredSession();
        return true;
      }

      try {
        sessionStorage.setItem("authPendingVerificationToken", tokenInspection.token);
        sessionStorage.setItem("authPendingVerificationName", localStorage.getItem("authName") || currentEmail);
        sessionStorage.setItem("authPendingVerificationEmail", currentEmail);
      } catch {
        localStorage.removeItem("authToken");
        navigate("/login", {
          replace: true,
          state: { from: { pathname: "/aura" } },
        });
        return true;
      }

      navigate(`/verify-email?email_client=${encodeURIComponent(currentEmail)}&purpose=periodic&return_to=/aura`, { replace: true });
      return true;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(translateErrorMessage(data.error, "Não foi possível validar o e-mail."));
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

    clearRequestCache();
    localStorage.removeItem("authToken");
    localStorage.removeItem("authName");
    localStorage.removeItem("authEmail");
    localStorage.removeItem("auraFinance.avatar");
    sessionStorage.removeItem("auraFinance.pwaInstallDismissed");
    notify({
      title: "Sessão encerrada",
      message: "Você saiu do Aura Finance com segurança.",
      variant: "success",
    });
    navigate("/", { replace: true });
  };

  const readJsonOrError = async (response, fallbackMessage) => {
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || fallbackMessage);
      if (payload.code) error.code = payload.code;
      if (payload.availableBalance !== undefined) error.availableBalance = payload.availableBalance;
      throw error;
    }
    return payload;
  };

  const fetchTransactions = async ({ force = false } = {}) => {
    const response = await authFetch("/api/financial-transactions", { forceRefresh: force });
    const data = await readJsonOrError(response, "Falha ao carregar transações.");
    setTransactions(data);
  };

  const fetchScheduledTransactions = async ({ force = false } = {}) => {
    const response = await authFetch("/api/financial-schedules", { forceRefresh: force });
    const data = await readJsonOrError(response, "Falha ao carregar agendamentos.");
    setScheduledTransactions(data);
  };

  const fetchInvestmentBoxes = async ({ force = false } = {}) => {
    const response = await authFetch("/api/investment-boxes", { forceRefresh: force });
    const data = await readJsonOrError(response, "Falha ao carregar caixinhas de investimento.");
    setInvestmentBoxes(data);
  };

  const fetchActivityLog = async ({ force = false } = {}) => {
    const response = await authFetch("/api/activity-logs", { forceRefresh: force });
    const data = await readJsonOrError(response, "Falha ao carregar o histórico de atividades.");
    setActivityLog(data);
  };

  useEffect(() => {
    if (!getAuthToken()) {
      setIsDataLoading(false);
      return;
    }

    setIsDataLoading(true);
    checkEmailVerification()
      .then(async (required) => {
        if (required) return null;

        let scheduledSummary = null;
        try {
          scheduledSummary = await processScheduledTransactionsOnLogin({
            apiBase: API_BASE,
            token: getAuthToken(),
          });

          if (scheduledSummary.processed > 0) {
            const movements = [];
            if (scheduledSummary.expenses > 0) movements.push(`${scheduledSummary.expenses} despesa(s)`);
            if (scheduledSummary.incomes > 0) movements.push(`${scheduledSummary.incomes} receita(s)`);
            notify({
              title: "Lançamentos programados atualizados",
              message: `${movements.join(" e ")} foram processadas até a data de hoje.`,
              variant: "success",
            });
          }

          if (scheduledSummary.remindersCreated > 0) {
            notify({
              title: "Lembretes mensais disponíveis",
              message: `${scheduledSummary.remindersCreated} despesa(s) sem data fixa aguardam sua baixa manual e ainda não afetam o saldo.`,
              variant: "info",
            });
          }
        } catch (processingError) {
          console.error(processingError);
          notify({
            title: "Não foi possível atualizar os agendamentos",
            message: translateErrorMessage(
              processingError,
              "O painel foi aberto, mas os lançamentos programados serão atualizados em uma próxima tentativa.",
            ),
            variant: "warning",
          });
        }

        return Promise.all([
          fetchTransactions({ force: Boolean(scheduledSummary?.processed || scheduledSummary?.remindersCreated) }),
          fetchScheduledTransactions({ force: Boolean(scheduledSummary?.processed || scheduledSummary?.remindersCreated) }),
          fetchInvestmentBoxes(),
          fetchActivityLog(),
        ]);
      })
      .catch((error) => console.error(error))
      .finally(() => setIsDataLoading(false));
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

  const effectiveTransactions = transactions.filter(isFinanciallyEffectiveTransaction);
  const balanceEffectiveTransactions = effectiveTransactions
    .filter((transaction) => transaction.affectsBalance !== false);
  const totalIncome = effectiveTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalExpense = effectiveTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const boxedInvestmentAmount = investmentBoxes
    .filter((box) => box.active)
    .reduce((total, box) => total + box.amount, 0);
  const totalInvested = boxedInvestmentAmount
    + effectiveTransactions
      .filter((transaction) => transaction.type === "investment")
      .reduce((total, transaction) => total + transaction.amount, 0);
  const balanceIncome = balanceEffectiveTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const balanceExpense = balanceEffectiveTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const balanceInvestment = balanceEffectiveTransactions
    .filter((transaction) => transaction.type === "investment")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const availableBalance = balanceIncome - balanceExpense - balanceInvestment - boxedInvestmentAmount;

  const assertTransactionWithinBalance = (transactionData, currentTransaction = null) => {
    if (currentTransaction?.affectsBalance === false) return;
    const limit = getOutgoingTransactionLimit(availableBalance, currentTransaction);
    if (!exceedsOutgoingTransactionLimit({
      type: transactionData?.type,
      amount: transactionData?.amount,
      availableBalance,
      currentTransaction,
    })) return;

    const error = new Error(buildBalanceLimitMessage(limit));
    error.code = "INSUFFICIENT_BALANCE";
    error.availableBalance = limit;
    throw error;
  };

  const refreshFinancialData = async () => {
    clearRequestCache("/api/financial-transactions");
    clearRequestCache("/api/financial-schedules");
    await Promise.all([fetchTransactions({ force: true }), fetchScheduledTransactions({ force: true })]);
  };

  const handleAddTransaction = async (newTransaction, { idempotencyKey } = {}) => {
    assertTransactionWithinBalance(newTransaction);

    const response = await authFetch("/api/transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(newTransaction),
    });
    await readJsonOrError(response, "Erro ao salvar transação.");
    clearRequestCache("/api/financial-transactions");
    await fetchTransactions({ force: true });
  };

  const handleAddScheduledTransaction = async (newScheduled, { idempotencyKey } = {}) => {
    const isFlexibleReminder = newScheduled?.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH;
    const endpoint = isFlexibleReminder ? "/api/reminder-schedules" : "/api/scheduled-transactions";
    const response = await authFetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(newScheduled),
    });
    await readJsonOrError(response, "Erro ao salvar agendamento.");

    if (isFlexibleReminder) {
      await processScheduledTransactionsOnLogin({ apiBase: API_BASE, token: getAuthToken() });
    }

    await refreshFinancialData();
  };

  const handleDeleteScheduledTransaction = async (id) => {
    const scheduled = scheduledTransactions.find((item) => String(item.id) === String(id));
    const approved = await confirm({
      title: "Excluir lançamento programado?",
      message: `O agendamento “${scheduled?.description || "Lançamento programado"}” será removido da sua agenda.`,
      confirmLabel: "Excluir agendamento",
    });
    if (!approved) return false;

    const response = await authFetch(`/api/scheduled-transactions/${id}`, { method: "DELETE" });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "Erro ao excluir agendamento.");
    }
    clearRequestCache("/api/financial-schedules");
    await fetchScheduledTransactions({ force: true });
    notify({
      title: "Agendamento excluído",
      message: "O lançamento programado foi removido com sucesso.",
      variant: "success",
    });
    return true;
  };

  const handleUpdateScheduledTransaction = async (id, scheduledData, { idempotencyKey } = {}) => {
    const currentSchedule = scheduledTransactions.find((item) => String(item.id) === String(id));
    const isFlexibleReminder = scheduledData?.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH
      || currentSchedule?.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH;
    const endpoint = isFlexibleReminder
      ? `/api/reminder-schedules/${id}`
      : `/api/scheduled-transactions/${id}`;
    const response = await authFetch(endpoint, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(scheduledData),
    });
    const payload = await readJsonOrError(response, "Erro ao atualizar agendamento.");
    clearRequestCache("/api/financial-schedules");
    await fetchScheduledTransactions({ force: true });
    return payload;
  };

  const handleMarkTransactionPaid = async (id) => {
    const transaction = transactions.find((item) => String(item.id) === String(id));
    if (transaction && exceedsOutgoingTransactionLimit({
      type: transaction.type,
      amount: transaction.amount,
      availableBalance,
    })) {
      notify({
        title: "Saldo insuficiente",
        message: buildBalanceLimitMessage(availableBalance),
        variant: "error",
      });
      return false;
    }

    const approved = await confirm({
      title: "Marcar despesa como paga?",
      message: `A despesa “${transaction?.description || "Despesa pendente"}” passará a afetar seu saldo com a data de hoje.`,
      confirmLabel: "Marcar como pago",
    });
    if (!approved) return false;

    const response = await authFetch(`/api/transactions/${id}/pay`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": createIdempotencyKey(`pay-reminder-${id}`),
      },
      body: JSON.stringify({}),
    });
    const payload = await readJsonOrError(response, "Não foi possível dar baixa na despesa.");
    clearRequestCache("/api/financial-transactions");
    await fetchTransactions({ force: true });
    notify({
      title: "Despesa paga",
      message: "A baixa foi registrada e o valor agora faz parte do saldo e do histórico financeiro.",
      variant: "success",
    });
    return payload;
  };

  const handleCreateBox = async ({ name, cdiPercent }, { idempotencyKey } = {}) => {
    const response = await authFetch("/api/investment-boxes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({ name, cdiPercent }),
    });
    await readJsonOrError(response, "Erro ao criar caixinha.");
    clearRequestCache("/api/investment-boxes");
    clearRequestCache("/api/activity-logs");
    await Promise.all([fetchInvestmentBoxes({ force: true }), fetchActivityLog({ force: true })]);
  };

  const handleTransferToBox = async ({ boxId, amount }, { idempotencyKey } = {}) => {
    if (amount > availableBalance) {
      return { error: "O valor informado é maior que o saldo disponível." };
    }

    try {
      const response = await authFetch(`/api/investment-boxes/${boxId}/transfer`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: JSON.stringify({ amount }),
      });
      await readJsonOrError(response, "Erro ao transferir para caixinha.");
      clearRequestCache("/api/investment-boxes");
      clearRequestCache("/api/activity-logs");
      await Promise.all([fetchInvestmentBoxes({ force: true }), fetchActivityLog({ force: true })]);
      return { success: true };
    } catch (error) {
      console.error(error);
      return { error: translateErrorMessage(error, "Erro ao transferir para a caixinha." )};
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
    clearRequestCache("/api/financial-transactions");
    clearRequestCache("/api/activity-logs");
    await Promise.all([fetchTransactions({ force: true }), fetchActivityLog({ force: true })]);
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
    clearRequestCache("/api/financial-transactions");
    await fetchTransactions({ force: true });
  };

  const handleUpdateTransaction = async (id, transactionData, { idempotencyKey } = {}) => {
    const currentTransaction = transactions.find((item) => String(item.id) === String(id));
    assertTransactionWithinBalance(transactionData, currentTransaction);

    const response = await authFetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(transactionData),
    });
    const payload = await readJsonOrError(response, "Erro ao atualizar transação.");
    clearRequestCache("/api/financial-transactions");
    await fetchTransactions({ force: true });
    return payload;
  };

  const dashboardProps = {
    transactions: effectiveTransactions,
    activityLog,
    totalInvested,
    scheduledTransactions,
    isLoading: isDataLoading,
    onDeleteTransaction: handleDeleteTransaction,
    onUpdateTransaction: handleUpdateTransaction,
    onUpdateScheduledTransaction: handleUpdateScheduledTransaction,
    onEditTransaction: openEditRoute,
  };

  return (
    <div className={`${styles.app} ${isSidebarCollapsed ? styles.sidebarCollapsed : ""}`}>
      <PwaInstallPrompt />
      <Sidebar
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((current) => !current)}
        onOpenJointAccounts={() => navigate("/aura/contaconjunta")}
      />
      <main className={styles.mainContent}>
        <Outlet context={{
          authFetch,
          transactions,
          effectiveTransactions,
          scheduledTransactions,
          investmentBoxes,
          activityLog,
          availableBalance,
          isDataLoading,
          dashboardProps,
          openTransactionModal: () => setModalOpen(true),
          onEditTransaction: openEditRoute,
          onDeleteTransaction: handleDeleteTransaction,
          onUpdateTransaction: handleUpdateTransaction,
          onMarkTransactionPaid: handleMarkTransactionPaid,
          onUpdateScheduledTransaction: handleUpdateScheduledTransaction,
          onDeleteScheduledTransaction: handleDeleteScheduledTransaction,
          onCreateBox: handleCreateBox,
          onTransfer: handleTransferToBox,
          onImportPreview: handleImportPreview,
          onImportConfirm: handleImportConfirm,
          onExportStatement: handleExportStatement,
        }} />
      </main>
      <FloatingButton onClick={() => setModalOpen(true)} />
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        onAddTransaction={handleAddTransaction}
        onAddScheduledTransaction={handleAddScheduledTransaction}
        initialType={location.pathname === "/aura/receitas" ? "income" : "expense"}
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
