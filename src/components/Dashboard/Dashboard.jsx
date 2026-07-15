import React from 'react';
import { Pie } from 'react-chartjs-2';

function Dashboard({ transactions }) {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const data = {
    labels: ['Receitas', 'Despesas'],
    datasets: [
      {
        data: [totalIncome, totalExpense],
        backgroundColor: ['#4CAF50', '#f44336'],
        borderColor: ['#fff', '#fff'],
        borderWidth: 2,
      },
    ],
  };

  const options = {
    plugins: {
      legend: { position: 'bottom' },
    },
  };

  return (
    <div className="tab-content">
      <h2>Resumo Geral</h2>
      <div className="summary-cards">
        <div className="card card-income">
          <span>Receitas</span>
          <strong>R$ {totalIncome.toFixed(2)}</strong>
        </div>
        <div className="card card-expense">
          <span>Despesas</span>
          <strong>R$ {totalExpense.toFixed(2)}</strong>
        </div>
        <div className="card card-balance">
          <span>Saldo</span>
          <strong>R$ {(totalIncome - totalExpense).toFixed(2)}</strong>
        </div>
      </div>
      <div className="chart-container">
        <Pie data={data} options={options} />
      </div>
    </div>
  );
}

export default Dashboard;