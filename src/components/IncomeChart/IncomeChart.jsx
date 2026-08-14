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
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);
function IncomeChart({ transactions }) {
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
        label: "Receitas por Categoria",
        data: amounts,
        backgroundColor: "rgba(47, 128, 237, 0.58)",
        borderColor: "#2f80ed",
        borderWidth: 1,
      },
    ],
  };
  const options = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { color: "#94a3b8" },
        grid: { color: "rgba(255, 255, 255, 0.1)" },
      },
      x: { ticks: { color: "#94a3b8" }, grid: { display: false } },
    },
  };
  return (
    <section className={styles.content}>
      <h1>Receitas por categoria</h1>
      <div className={styles.chartContainer}>
        <Bar data={data} options={options} />
      </div>
    </section>
  );
}
export default IncomeChart;
