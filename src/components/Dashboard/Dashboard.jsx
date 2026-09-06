import { Pie } from "react-chartjs-2";
import { useEffect, useState } from "react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { FaEdit, FaEye, FaEyeSlash } from "react-icons/fa";
import styles from "./Dashboard.module.css";
import { usePrivacy } from "../Privacy/PrivacyContext";
import { usePreferences } from "../Preferences/PreferencesContext";
import AnimatedNumber from "../AnimatedNumber/AnimatedNumber";
import DataSkeleton from "../Loading/DataSkeleton";
import {
  formatScheduledDate,
  formatTransactionDate,
  getScheduledSortTimestamp,
  parseIsoDate,
} from "../../lib/dashboardDates";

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
  totalInvested = 0,
  scheduledTransactions = [],
  onUpdateScheduledTransaction,
  onEditTransaction,
  isLoading = false,
}) {
  const { isPrivate, privacyMask } = usePrivacy();
  const { movementColors } = usePreferences();
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [userName, setUserName] = useState(getStoredUserName);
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

  if (isLoading) return <DataSkeleton variant="dashboard" />;

  const greeting = `${getTimeGreeting(currentTime)}, ${firstName} 👋`;
  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalExpense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const date = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const totalScheduled = scheduledTransactions.length;
  const upcomingScheduled = [...scheduledTransactions]
    .sort((first, second) => getScheduledSortTimestamp(first) - getScheduledSortTimestamp(second))
    .slice(0, 4);
  const recentTransactions = [...transactions]
    .sort((first, second) => {
      const secondDate = parseIsoDate(second.date)?.getTime() ?? Number.NEGATIVE_INFINITY;
      const firstDate = parseIsoDate(first.date)?.getTime() ?? Number.NEGATIVE_INFINITY;
      return secondDate - firstDate;
    })
    .slice(0, 5);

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
  function PrivacyToggle() {
    const { isPrivate: privacyEnabled, togglePrivacy } = usePrivacy();
    const label = privacyEnabled ? "Exibir valores" : "Ocultar valores";

    return (
      <button
        type="button"
        className={styles.privacyToggle}
        onClick={togglePrivacy}
        aria-pressed={privacyEnabled}
        aria-label={label}
        title={label}
      >
        <span className={styles.icon}>{privacyEnabled ? <FaEyeSlash /> : <FaEye />}</span>
        <span>{label}</span>
      </button>
    );
  }

  const animatedCurrency = (value) => (
    <AnimatedNumber value={value} duration={2000} formatter={(current) => currency.format(current)} />
  );

  return (
    <section className={styles.content}>
      <div className={styles.heading}>
        <p className={styles.userGreeting}>{greeting}</p>
        <div className={styles.headingActions}>
          <h1>Resumo geral</h1>
          <PrivacyToggle />
        </div>
      </div>
      <div className={styles.summaryCards}>
        <div className={`${styles.cardreceita} ${styles.income}`} style={{ "--movement-color": movementColors.income }}>
          <span>Receitas</span>
          <strong>{isPrivate ? privacyMask : animatedCurrency(totalIncome)}</strong>
        </div>
        <div className={`${styles.cardinvestimento} ${styles.invest}`} style={{ "--movement-color": movementColors.investment }}>
          <span>Investimentos</span>
          <strong>{isPrivate ? privacyMask : animatedCurrency(totalInvested)}</strong>
        </div>
        <div className={`${styles.carddespesa} ${styles.expense}`} style={{ "--movement-color": movementColors.expense }}>
          <span>Despesas</span>
          <strong>{isPrivate ? privacyMask : animatedCurrency(totalExpense)}</strong>
        </div>
        <div className={`${styles.cardagendados} ${styles.scheduled}`}>
          <span>Programados</span>
          <strong>{totalScheduled}</strong>
        </div>
        <div className={`${styles.cardsaldo} ${styles.balance}`} style={{ "--movement-color": movementColors.other }}>
          <span>Saldo</span>
          <strong>{isPrivate ? privacyMask : animatedCurrency(totalIncome - totalExpense - totalInvested)}</strong>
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
                          {formatScheduledDate(item, date)}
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
        <section className={`${styles.tableCard} ${styles.recentTransactions}`}>
          <div className={styles.tableHeader}>
            <div>
              <p>Movimentações</p>
              <h2>Registros recentes</h2>
            </div>
            <span>{recentTransactions.length} itens</span>
          </div>
          {recentTransactions.length ? (
            <div className={styles.tableScroll}>
              <table>
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Data</th>
                    <th>Tipo</th>
                    <th>Valor</th>
                    {onEditTransaction ? <th>Ações</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>
                        <strong>{transaction.description}</strong>
                        <small>{transaction.category}</small>
                      </td>
                      <td>{formatTransactionDate(transaction.date, date)}</td>
                      <td>
                        <span className={styles.status}>
                          {transaction.type === "income" ? "Receita" : transaction.type === "expense" ? "Despesa" : "Investimento"}
                        </span>
                      </td>
                      <td className={`${styles.amount} ${styles[transaction.type]}`} style={{ "--movement-color": movementColors[transaction.type] }}>
                        {isPrivate ? privacyMask : currency.format(transaction.amount)}
                      </td>
                      {onEditTransaction ? (
                        <td>
                          <button
                            type="button"
                            className={styles.actionButton}
                            onClick={() => handleEdit(transaction, "transacao")}
                            aria-label={`Editar registro ${transaction.description}`}
                            title="Editar registro"
                          >
                            <FaEdit />
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.empty}>Nenhum registro recente.</p>
          )}
        </section>
      </div>
    </section>
  );
}

export default Dashboard;
