import React from 'react';
import { Bar } from 'react-chartjs-2';

function IncomeChart({ transactions }) {
  const incomes = transactions.filter((t) => t.type === 'income');
  const categories = [...new Set(incomes.map((t) => t.category))];
  const amounts = categories.map((cat) =>
    incomes.filter((t) => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
  );

  const data = {
    labels: categories,
    datasets: [
      {
        label: 'Receitas por Categoria',
        data: amounts,
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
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
      <h2>Receitas por Categoria</h2>
      <div className="chart-container">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

export default IncomeChart;