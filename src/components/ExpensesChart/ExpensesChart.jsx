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
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);
function ExpensesChart({ transactions }) {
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
        backgroundColor: "rgba(255, 130, 152, .65)",
        borderColor: "#ff8298",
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
        grid: { color: "#4f3047" },
      },
      x: { ticks: { color: "#a9c0db" }, grid: { display: false } },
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
