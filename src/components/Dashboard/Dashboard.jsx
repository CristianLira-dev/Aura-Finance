import { Pie } from "react-chartjs-2";
import { useEffect, useState } from "react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { FaEdit, FaTrash, FaEye, FaEyeSlash, FaCalendarAlt, FaChevronDown } from "react-icons/fa";
import styles from "./Dashboard.module.css";
import { useFeedback } from "../Feedback/FeedbackContext";
import { usePrivacy } from "../Privacy/PrivacyContext";
import { usePreferences } from "../Preferences/PreferencesContext";

ChartJS.register(ArcElement, Tooltip, Legend);

function getStoredUserName() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("authName")?.trim() || "";
}

function getTimeGreeting(date) {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function Dashboard({
  transactions,
  activityLog,
  totalInvested = 0,
  scheduledTransactions = [],
  onDeleteTransaction,
  onUpdateTransaction,
  onUpdateScheduledTransaction,
  onEditTransaction,
}) {
  const { confirm, notify } = useFeedback();
  const { isPrivate, privacyMask } = usePrivacy();
  const { movementColors } = usePreferences();
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [userName, setUserName] = useState(getStoredUserName);
  const [mobileScope, setMobileScope] = useState("all");
  const firstName = userName.split(/\s+/)[0] || "usuário";

  useEffect(() => {
    const updateCurrentTime = () => setCurrentTime(new Date());
    const intervalId = window.setInterval(updateCurrentTime, 60 * 1000);
    const updateUserName = () => setUserName(getStoredUserName());
    window.addEventListener("storage", updateUserName);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("storage", updateUserName);
    };
  }, []);

  const greeting = `${getTimeGreeting(currentTime)}, ${firstName} 👋`;
  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalExpense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const recentRecords = [
    ...transactions.map((transaction) => ({
      ...transaction,
      source: "transaction",
      recordType: transaction.type,
      recordDate: transaction.date,
      sortDate: transaction.createdAt || `${transaction.date}T12:00:00`,
    })),
    ...activityLog.map((event) => ({
      ...event,
      source: "activity-log",
      recordType: event.type,
      recordDate: event.createdAt.slice(0, 10),
      sortDate: event.createdAt,
    })),
  ].sort((first, second) => new Date(second.sortDate) - new Date(first.sortDate));
  const visibleRecentRecords = mobileScope === "all"
    ? recentRecords
    : recentRecords.filter((record) => mobileScope === "investment"
      ? ["investment", "investment-transfer", "box-created"].includes(record.recordType)
      : record.recordType === mobileScope);
  const handlePeriodClick = () => notify({
    title: "Período atual",
    message: "O Dashboard está mostrando o mês corrente.",
    variant: "info",
  });
  const mobileScopeOptions = [
    { value: "all", label: "Tudo" },
    { value: "income", label: "Receitas" },
    { value: "expense", label: "Despesas" },
    { value: "investment", label: "Investimentos" },
  ];
  const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const date = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const currentPeriod = new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "numeric",
  }).format(currentTime);
  const totalScheduled = scheduledTransactions.length;
  const upcomingScheduled = [...scheduledTransactions]
    .sort((first, second) => new Date(first.nextDate) - new Date(second.nextDate))
    .slice(0, 4);

  const handleDelete = async (id) => {
    const approved = await confirm({
      title: "Excluir lançamento?",
      message: "Esta ação removerá o lançamento permanentemente e não poderá ser desfeita.",
      confirmLabel: "Excluir lançamento",
    });
    if (!approved) return;

    try {
      await onDeleteTransaction(id);
      notify({
        title: "Lançamento excluído",
        message: "O registro foi removido da sua lista.",
        variant: "success",
      });
    } catch (error) {
      notify({
        title: "Não foi possível excluir",
        message: error.message || "Tente novamente em instantes.",
        variant: "error",
      });
    }
  };

  const handleEdit = (record, recordType) => {
    if (record?.id) onEditTransaction?.(record, recordType);
  };

  const data = {
    labels: ["Receitas", "Despesas"],
    datasets: [{
      data: [totalIncome, totalExpense],
        backgroundColor: [movementColors.income, movementColors.expense],
      borderColor: ["#102b4d", "#102b4d"],
      borderWidth: 3,
    }],
  };
  const options = {
    plugins: { legend: { position: "bottom", labels: { color: "#b9cde5" } } },
  };
  const recordDetails = {
    income: { label: "Receita", status: "Recebido", amountPrefix: "+" },
    expense: { label: "Despesa", status: "Pago", amountPrefix: "-" },
    investment: { label: "Investimento", status: "Aplicado", amountPrefix: "-" },
    "investment-transfer": {
      label: "Investimento",
      status: "Transferido",
      amountPrefix: "+",
    },
    "box-created": { label: "Caixinha", status: "Criada", amountPrefix: "" },
  };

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

  return (
    <section className={styles.content}>
      <div className={styles.heading}>
        <p className={styles.userGreeting}>{greeting}</p>
        <div className={styles.headingActions}>
          <h1>Resumo geral</h1>
          <PrivacyToggle />
        </div>
      </div>
      <div className={styles.mobileControls} aria-label="Filtros rápidos do dashboard">
        <button type="button" className={styles.periodChip} aria-label="Período atual" onClick={handlePeriodClick}>
          <span><FaCalendarAlt aria-hidden="true" /> {currentPeriod}</span>
          <FaChevronDown aria-hidden="true" />
        </button>
        <div className={styles.scopeTabs} role="tablist" aria-label="Filtrar movimentações">
          {mobileScopeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={mobileScope === option.value}
              className={mobileScope === option.value ? styles.scopeTabActive : styles.scopeTab}
              onClick={() => setMobileScope(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.summaryCards}>
        <div className={`${styles.cardreceita} ${styles.income}`} style={{ "--movement-color": movementColors.income }}>
          <span>Receitas</span>
          <strong>
            {isPrivate ? privacyMask : currency.format(totalIncome)}
          </strong>
        </div>
        <div className={`${styles.cardinvestimento} ${styles.invest}`} style={{ "--movement-color": movementColors.investment }}>
          <span>Investimentos</span>
          <strong>
            {isPrivate ? privacyMask : currency.format(totalInvested)}
          </strong>
        </div>
        <div className={`${styles.carddespesa} ${styles.expense}`} style={{ "--movement-color": movementColors.expense }}>
          <span>Despesas</span>
          <strong>
            {isPrivate ? privacyMask : currency.format(totalExpense)}
          </strong>
        </div>
        <div className={`${styles.cardagendados} ${styles.scheduled}`}>
          <span>Programados</span>
          <strong>{totalScheduled}</strong>
        </div>
        <div className={`${styles.cardsaldo} ${styles.balance}`} style={{ "--movement-color": movementColors.other }}>
          <span>Saldo</span>
          <strong>
            {isPrivate
              ? privacyMask
              : currency.format(totalIncome - totalExpense - totalInvested)}
          </strong>
        </div>
      </div>
      <div className={styles.overview}>
        <div className={styles.chartContainer}>
          <Pie data={data} options={options} />
          <div className={styles.scheduledPanel}>
            <div className={styles.scheduledHeader}>
              <p>Próximos lançamentos</p>
              <span>{upcomingScheduled.length} itens</span>
            </div>
            {upcomingScheduled.length ? (
              <ul className={styles.scheduledList}>
                {upcomingScheduled.map((item) => (
                  <li key={item.id}>
                    <div className={styles.scheduledMeta}>
                      <div>
                        <strong>{item.description}</strong>
                        <small>
                          {item.category} •{" "}
                          {date.format(new Date(`${item.nextDate}T00:00:00`))}
                        </small>
                      </div>
                      {onUpdateScheduledTransaction ? (
                        <button
                          type="button"
                          className={styles.actionButton}
                          onClick={() => handleEdit(item, "agendamento")}
                          aria-label={`Editar agendamento ${item.description}`}
                          title="Editar agendamento"
                        >
                          <FaEdit />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>Nenhum lançamento agendado.</p>
            )}
          </div>
        </div>
        <div className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <div>
              <p>Registros recentes</p>
              <h2>Todos os lançamentos</h2>
            </div>
              <span>{visibleRecentRecords.length} lançamentos</span>
          </div>
          {visibleRecentRecords.length ? (
            <div className={styles.tableScroll}>
              <table>
  <thead>
    <tr>
      <th>Categoria</th>
      <th>Data</th>
      <th>Status</th>
      <th>Valor</th>
      <th>Ações</th>
    </tr>
  </thead>
  <tbody>
            {visibleRecentRecords.map((record) => {
      const details = recordDetails[record.recordType];
      return (
        <tr key={record.id}>
          <td data-label="Categoria">
            <strong className={styles.recordDescription}>{record.description || record.category}</strong>
            <small className={styles.recordCategory}>{record.category}</small>
          </td>
          <td data-label="Data">
            {date.format(
              new Date(`${record.recordDate}T12:00:00`),
            )}
          </td>
          <td data-label="Status">
            <span className={styles.status}>
              {details.status}
            </span>
          </td>
          <td data-label="Valor"
            className={`${styles.amount} ${styles[record.recordType]}`}
            style={{ "--movement-color": record.recordType === "income" ? movementColors.income : record.recordType === "expense" ? movementColors.expense : record.recordType === "investment" || record.recordType === "investment-transfer" || record.recordType === "box-created" ? movementColors.investment : movementColors.transfer }}
          >
            {isPrivate
              ? privacyMask
              : record.amount
                ? `${details.amountPrefix}${currency.format(record.amount)}`
                : "—"}
          </td>
          <td data-label="Ações">
            {(record.source === "transaction") &&
              (record.recordType === "income" || record.recordType === "expense") &&
              record.id ? (
              <div className={styles.actionGroup}>
                {onUpdateTransaction ? (
                  <button
                    type="button"
                    className={styles.actionButton}
                    onClick={() => handleEdit(record, "transacao")}
                    aria-label={`Editar lançamento ${record.description}`}
                    title="Editar lançamento"
                  >
                    <FaEdit />
                  </button>
                ) : null}
                {onDeleteTransaction ? (
                  <button
                    type="button"
                    className={`${styles.actionButton} ${styles.deleteButton}`}
                    onClick={() => void handleDelete(record.id)}
                    aria-label={`Excluir lançamento ${record.description}`}
                    title="Excluir lançamento"
                  >
                    <FaTrash />
                  </button>
                ) : null}
              </div>
            ) : null}
          </td>
        </tr>
      );
    })}
  </tbody>
</table>
            </div>
          ) : (
            <p className={styles.empty}>{mobileScope === "all" ? "Nenhum lançamento registrado ainda." : "Nenhum lançamento neste filtro."}</p>
          )}
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
