export function getRecordSelectionSummary(records = []) {
  const selected = records.filter((record) => ["income", "expense"].includes(record?.type));
  const income = selected
    .filter((record) => record.type === "income")
    .reduce((total, record) => total + Number(record.amount || 0), 0);
  const expense = selected
    .filter((record) => record.type === "expense")
    .reduce((total, record) => total + Number(record.amount || 0), 0);

  const hasIncome = selected.some((record) => record.type === "income");
  const hasExpense = selected.some((record) => record.type === "expense");

  return {
    hasSelection: selected.length > 0,
    selectedCount: selected.length,
    income,
    expense,
    balance: income - expense,
    showIncome: hasIncome && hasExpense,
    showExpense: hasExpense,
    showBalance: hasIncome,
  };
}
