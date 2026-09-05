import { Bar } from "react-chartjs-2";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import styles from "./IncomeChart.module.css";
import { usePrivacy } from "../Privacy/PrivacyContext";
import { usePreferences, withAlpha } from "../Preferences/PreferencesContext";
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
function IncomeChart({ transactions }) {
  const { isPrivate, privacyMask } = usePrivacy();
  const { movementColors } = usePreferences();
  const incomes = transactions.filter((t) => t.type === "income");
  const categories = [...new Set(incomes.map((t) => t.category))];
  const amounts = categories.map((cat) =>
    incomes
      .filter((t) => t.category === cat)
      .reduce((acc, t) => acc + t.amount, 0),
  );
  const data = {
    labels: categories,
    datasets: [
      {
        label: "Receitas",
        data: amounts,
        backgroundColor: withAlpha(movementColors.income, 0.58),
        borderColor: movementColors.income,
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
      <div className={styles.chartContainer}>
        <Bar data={data} options={options} />
      </div>
    </section>
  );
}
export default IncomeChart;
