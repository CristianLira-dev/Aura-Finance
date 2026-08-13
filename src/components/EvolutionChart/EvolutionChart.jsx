import { Line } from "react-chartjs-2";
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import styles from "./EvolutionChart.module.css";
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);
function EvolutionChart({ transactions }) {
  const months = {};
  transactions.forEach((t) => {
    const month = t.date.slice(0, 7);
    if (!months[month]) months[month] = { income: 0, expense: 0 };
    if (t.type === "income" || t.type === "expense") months[month][t.type] += t.amount;
  });
  const labels = Object.keys(months).sort();
  const data = {
    labels,
    datasets: [
      {
        label: "Receitas",
        data: labels.map((m) => months[m].income),
        borderColor: "#5cf0b4",
        backgroundColor: "rgba(92, 240, 180, .1)",
        fill: true,
        tension: 0.3,
      },
      {
        label: "Despesas",
        data: labels.map((m) => months[m].expense),
        borderColor: "#ff8298",
        backgroundColor: "rgba(255, 130, 152, .1)",
        fill: true,
        tension: 0.3,
      },
      {
        label: "Saldo",
        data: labels.map((m) => months[m].income - months[m].expense),
        borderColor: "#61c8ff",
        backgroundColor: "rgba(97, 200, 255, .1)",
        fill: true,
        tension: 0.3,
        borderDash: [5, 5],
      },
    ],
  };
  const options = {
    responsive: true,
    plugins: { legend: { labels: { color: "#b9cde5" } } },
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
      <h1>Evolução mensal</h1>
      <div className={styles.chartContainer}>
        <Line data={data} options={options} />
      </div>
    </section>
  );
}
export default EvolutionChart;
