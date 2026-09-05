import { Bar } from "react-chartjs-2";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import styles from "./ExpensesChart.module.css";
import { usePrivacy } from "../Privacy/PrivacyContext";
import { usePreferences, withAlpha } from "../Preferences/PreferencesContext";
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
function ExpensesChart({ transactions }) {
  const { isPrivate, privacyMask } = usePrivacy();
  const { movementColors } = usePreferences();
  const expenses = transactions.filter((t) => t.type === "expense");
  const categories = [...new Set(expenses.map((t) => t.category))];
  const amounts = categories.map((cat) =>
    expenses
      .filter((t) => t.category === cat)
      .reduce((acc, t) => acc + t.amount, 0),
  );
  const data = {
    labels: categories,
    datasets: [
      {
        label: "Despesas por Categoria",
        data: amounts,
        backgroundColor: withAlpha(movementColors.expense, 0.58),
        borderColor: movementColors.expense,
        borderWidth: 1,
      },
    ],
  };
  const options = {
    responsive: true,
    animation: { duration: 2000, easing: "easeOutQuart" },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `Valor: ${isPrivate ? privacyMask : currencyFormatter.format(context.parsed.y || 0)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          color: "#94a3b8",
          callback: (value) => (isPrivate ? privacyMask : currencyFormatter.format(value)),
        },
        grid: { color: "rgba(255, 255, 255, 0.1)" },
      },
      x: { ticks: { color: "#94a3b8" }, grid: { display: false } },
    },
  };
  return (
    <section className={styles.content}>
      <h1>Despesas por categoria</h1>
      <div className={styles.chartContainer}>
        <Bar data={data} options={options} />
      </div>
    </section>
  );
}
export default ExpensesChart;
