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
        backgroundColor: "rgba(77, 228, 255, .62)",
        borderColor: "#4de4ff",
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
        ticks: { color: "#a9c0db" },
        grid: { color: "#234568" },
      },
      x: { ticks: { color: "#a9c0db" }, grid: { display: false } },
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
