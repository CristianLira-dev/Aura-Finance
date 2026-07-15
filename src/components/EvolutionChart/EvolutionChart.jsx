import React from 'react';
import { Line } from 'react-chartjs-2';

function EvolutionChart({ transactions }) {
  // Agrupa por mês
  const months = {};
  transactions.forEach((t) => {
    const month = t.date.slice(0, 7); // YYYY-MM
    if (!months[month]) {
      months[month] = { income: 0, expense: 0 };
    }
    if (t.type === 'income') {
      months[month].income += t.amount;
    } else {
      months[month].expense += t.amount;
    }
  });

  const sortedMonths = Object.keys(months).sort();
  const incomeData = sortedMonths.map((m) => months[m].income);
  const expenseData = sortedMonths.map((m) => months[m].expense);
  const balanceData = sortedMonths.map((m) => months[m].income - months[m].expense);

  const data = {
    labels: sortedMonths,
    datasets: [
      {
        label: 'Receitas',
        data: incomeData,
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.2)',
        fill: true,
        tension: 0.1,
      },
      {
        label: 'Despesas',
        data: expenseData,
        borderColor: '#f44336',
        backgroundColor: 'rgba(244, 67, 54, 0.2)',
        fill: true,
        tension: 0.1,
      },
      {
        label: 'Saldo',
        data: balanceData,
        borderColor: '#2196F3',
        backgroundColor: 'rgba(33, 150, 243, 0.2)',
        fill: true,
        tension: 0.1,
        borderDash: [5, 5],
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  return (
    <div className="tab-content">
      <h2>Evolução Mensal</h2>
      <div className="chart-container">
        <Line data={data} options={options} />
      </div>
    </div>
  );
}

export default EvolutionChart;