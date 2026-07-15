import React from 'react';
import { Bar } from 'react-chartjs-2';

function ExpensesChart({ transactions }) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const categories = [...new Set(expenses.map((t) => t.category))];
  const amounts = categories.map((cat) =>
    expenses.filter((t) => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
  );

  const data = {
    labels: categories,
    datasets: [
      {
        label: 'Despesas por Categoria',
        data: amounts,
        backgroundColor: 'rgba(255, 99, 132, 0.6)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  return (
    <div className="tab-content">
      <h2>Despesas por Categoria</h2>
      <div className="chart-container">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

export default ExpensesChart;