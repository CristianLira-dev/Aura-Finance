import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import styles from "./EvolutionChart.module.css";
import { usePrivacy } from "../Privacy/PrivacyContext";
import { usePreferences, withAlpha } from "../Preferences/PreferencesContext";
import AnimatedNumber from "../AnimatedNumber/AnimatedNumber";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

function toMonthDate(monthKey) {
  return new Date(`${monthKey}-01T00:00:00.000Z`);
}

function toMonthKey(date) {
  return date.toISOString().slice(0, 7);
}

function addMonths(date, amount) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1));
}

function EvolutionChart({ transactions }) {
  const { isPrivate, privacyMask } = usePrivacy();
  const { movementColors } = usePreferences();
  const evolution = useMemo(() => {
    const validTransactions = transactions.filter((transaction) => (
      (transaction.type === "income" || transaction.type === "expense")
      && Number.isFinite(Number(transaction.amount))
      && /^\d{4}-\d{2}-\d{2}$/.test(transaction.date || "")
    ));

    if (validTransactions.length === 0) {
      return { hasData: false, labels: [], income: [], expense: [], balance: [], totalIncome: 0, totalExpense: 0 };
    }

    const totalsByMonth = new Map();
    validTransactions.forEach((transaction) => {
      const monthKey = transaction.date.slice(0, 7);
      const current = totalsByMonth.get(monthKey) || { income: 0, expense: 0 };
      current[transaction.type] += Number(transaction.amount);
      totalsByMonth.set(monthKey, current);
    });

    const transactionMonths = [...totalsByMonth.keys()].sort();
    const firstTransactionMonth = toMonthDate(transactionMonths[0]);
    const latestTransactionMonth = toMonthDate(transactionMonths.at(-1));
    const currentMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    const lastMonth = latestTransactionMonth > currentMonth ? latestTransactionMonth : currentMonth;
    const monthsBetween = (
      (lastMonth.getUTCFullYear() - firstTransactionMonth.getUTCFullYear()) * 12
      + lastMonth.getUTCMonth() - firstTransactionMonth.getUTCMonth()
    );
    const firstMonth = monthsBetween < 5 ? addMonths(lastMonth, -5) : firstTransactionMonth;

    const labels = [];
    const income = [];
    const expense = [];
    const balance = [];
    let accumulatedBalance = 0;

    for (let date = firstMonth; date <= lastMonth; date = addMonths(date, 1)) {
      const monthKey = toMonthKey(date);
      const totals = totalsByMonth.get(monthKey) || { income: 0, expense: 0 };
      accumulatedBalance += totals.income - totals.expense;
      labels.push(monthFormatter.format(date).replace(".", ""));
      income.push(totals.income);
      expense.push(totals.expense);
      balance.push(accumulatedBalance);
    }

    return {
      hasData: true,
      labels,
      income,
      expense,
      balance,
      totalIncome: income.reduce((total, value) => total + value, 0),
      totalExpense: expense.reduce((total, value) => total + value, 0),
    };
  }, [transactions]);

  const currentBalance = evolution.balance.at(-1) || 0;
  const previousBalance = evolution.balance.at(-2) || 0;
  const monthlyVariation = currentBalance - previousBalance;
  const chartData = {
    labels: evolution.labels,
    datasets: [
      {
        label: "Saldo acumulado",
        data: evolution.balance,
        borderColor: movementColors.investment,
        backgroundColor: withAlpha(movementColors.investment, 0.16),
        fill: true,
        tension: 0.38,
        borderWidth: 3,
        pointBackgroundColor: movementColors.investment,
        pointBorderColor: "#0b0d0f",
        pointBorderWidth: 2,
        pointHoverRadius: 6,
        pointRadius: 3,
      },
      {
        label: "Receitas",
        data: evolution.income,
        borderColor: movementColors.income,
        backgroundColor: withAlpha(movementColors.income, 0.08),
        tension: 0.32,
        borderWidth: 2,
        pointBackgroundColor: movementColors.income,
        pointHoverRadius: 5,
        pointRadius: 2,
      },
      {
        label: "Despesas",
        data: evolution.expense,
        borderColor: movementColors.expense,
        backgroundColor: withAlpha(movementColors.expense, 0.08),
        tension: 0.32,
        borderWidth: 2,
        pointBackgroundColor: movementColors.expense,
        pointHoverRadius: 5,
        pointRadius: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    animation: { duration: 2000, easing: "easeOutQuart" },
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: "#c8d8eb",
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          pointStyle: "circle",
          padding: 20,
          font: { family: "Inter, system-ui, sans-serif", size: 12, weight: "600" },
        },
      },
      tooltip: {
        backgroundColor: "rgba(6, 20, 38, 0.96)",
        borderColor: "rgba(255, 255, 255, 0.16)",
        borderWidth: 1,
        padding: 12,
        titleColor: "#ffffff",
        bodyColor: "#cbd5e1",
        displayColors: true,
        callbacks: {
          label: (context) => `${context.dataset.label}: ${isPrivate ? privacyMask : currencyFormatter.format(context.parsed.y || 0)}`,
        },
      },
    },
    scales: {
      y: {
        ticks: {
          color: "#94a3b8",
          padding: 10,
          maxTicksLimit: 6,
          callback: (value) => (isPrivate ? privacyMask : compactCurrencyFormatter.format(value)),
        },
        grid: { color: "rgba(255, 255, 255, 0.1)", drawTicks: false },
        border: { display: false },
      },
      x: {
        ticks: { color: "#98afca", padding: 8, maxRotation: 0, autoSkipPadding: 18 },
        grid: { display: false },
        border: { display: false },
      },
    },
  };

  const animatedCurrency = (value, formatter = currencyFormatter.format.bind(currencyFormatter)) => (
    <AnimatedNumber value={value} duration={2000} formatter={formatter} />
  );

  return (
    <section className={styles.content} aria-labelledby="evolution-title">
      <div className={styles.heading}>
        <div className={styles.balanceHighlight} style={{ "--metric-color": movementColors.investment, "--metric-tint": withAlpha(movementColors.investment, 0.1) }}>
          <span>Saldo atual</span>
          <strong style={{ "--movement-color": movementColors.investment }}>{isPrivate ? privacyMask : animatedCurrency(currentBalance)}</strong>
        </div>
      </div>

      {evolution.hasData ? (
        <>
          <div className={styles.metrics} aria-label="Resumo da evolução financeira">
            <article className={styles.metricCard} style={{ "--metric-color": movementColors.income, "--metric-tint": withAlpha(movementColors.income, 0.1) }}>
              <span>Receitas no período</span>
              <strong style={{ "--movement-color": movementColors.income }}>{isPrivate ? privacyMask : animatedCurrency(evolution.totalIncome)}</strong>
            </article>
            <article className={styles.metricCard} style={{ "--metric-color": movementColors.expense, "--metric-tint": withAlpha(movementColors.expense, 0.1) }}>
              <span>Despesas no período</span>
              <strong style={{ "--movement-color": movementColors.expense }}>{isPrivate ? privacyMask : animatedCurrency(evolution.totalExpense)}</strong>
            </article>
            <article className={styles.metricCard} style={{ "--metric-color": movementColors.transfer, "--metric-tint": withAlpha(movementColors.transfer, 0.1) }}>
              <span>Variação no último mês</span>
              <strong style={{ "--movement-color": movementColors.transfer }}>
                {isPrivate ? privacyMask : animatedCurrency(monthlyVariation, (current) => `${monthlyVariation > 0 ? "+" : ""}${currencyFormatter.format(current)}`)}
              </strong>
            </article>
          </div>
          <div className={styles.chartContainer}>
            <Line data={chartData} options={chartOptions} aria-label="Gráfico de linhas da evolução financeira" />
          </div>
        </>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>↗</span>
          <h2>Sem dados para exibir</h2>
          <p>Adicione receitas ou despesas para visualizar sua evolução financeira em linhas.</p>
        </div>
      )}
    </section>
  );
}

export default EvolutionChart;
