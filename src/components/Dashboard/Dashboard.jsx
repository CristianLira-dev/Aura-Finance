import { Pie } from "react-chartjs-2";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import styles from "./Dashboard.module.css";

ChartJS.register(ArcElement, Tooltip, Legend);

function Dashboard({ transactions }) {
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalExpense = expenses.reduce((acc, t) => acc + t.amount, 0);
  const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const date = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const data = {
    labels: ["Receitas", "Despesas"],
    datasets: [
      {
        data: [totalIncome, totalExpense],
        backgroundColor: ["#5cf0b4", "#ff8298"],
        borderColor: ["#102b4d", "#102b4d"],
        borderWidth: 3,
      },
    ],
  };
  const options = {
    plugins: { legend: { position: "bottom", labels: { color: "#b9cde5" } } },
  };

  return (
    <section className={styles.content}>
      <div className={styles.heading}>
        <p>Visão financeira</p>
        <h1>Resumo geral</h1>
      </div>
      <div className={styles.summaryCards}>
        <div className={`${styles.cardreceita} ${styles.income}`}>
          <span>Receitas</span>
          <strong>{currency.format(totalIncome)}</strong>
        </div>
        <div className={`${styles.cardinvestimento} ${styles.invest}`}>
          <span>Investimentos</span>
          <strong>{currency.format(totalIncome)}</strong>
        </div>
        <div className={`${styles.carddespesa} ${styles.expense}`}>
          <span>Despesas</span>
          <strong>{currency.format(totalExpense)}</strong>
        </div>
        <div className={`${styles.cardsaldo} ${styles.balance}`}>
          <span>Saldo</span>
          <strong>{currency.format(totalIncome - totalExpense)}</strong>
        </div>
      </div>
      <div className={styles.overview}>
        <div className={styles.chartContainer}>
          <Pie data={data} options={options} />
        </div>
        <div className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <div>
              <p>Registros recentes</p>
              <h2>Despesas</h2>
            </div>
            <span>{expenses.length} lançamentos</span>
          </div>
          {expenses.length ? (
            <div className={styles.tableScroll}>
              <table>
                <thead>
                  <tr>
                    <th>Detalhe</th>
                    <th>Categoria</th>
                    <th>Data</th>
                    <th>Status</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>
                        <strong>{expense.description}</strong>
                        <small>Saída registrada</small>
                      </td>
                      <td>{expense.category}</td>
                      <td>
                        {date.format(new Date(`${expense.date}T12:00:00`))}
                      </td>
                      <td>
                        <span className={styles.status}>Pago</span>
                      </td>
                      <td className={styles.amount}>
                        -{currency.format(expense.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.empty}>Nenhuma despesa registrada ainda.</p>
          )}
        </div>
      </div>
    </section>
  );
}
export default Dashboard;
