import { isFinanciallyEffectiveTransaction } from "./transactions";

const OUTGOING_TYPES = new Set(["expense", "investment"]);

function toFiniteAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function normalizeAvailableBalance(value) {
  return Math.max(0, toFiniteAmount(value));
}

export function isOutgoingTransaction(type) {
  return OUTGOING_TYPES.has(String(type || ""));
}

export function getOutgoingTransactionLimit(availableBalance, currentTransaction = null) {
  let limit = toFiniteAmount(availableBalance);

  if (currentTransaction && currentTransaction.affectsBalance !== false && isFinanciallyEffectiveTransaction(currentTransaction)) {
    const currentAmount = toFiniteAmount(currentTransaction.amount);
    if (currentTransaction.type === "income") limit -= currentAmount;
    if (isOutgoingTransaction(currentTransaction.type)) limit += currentAmount;
  }

  return normalizeAvailableBalance(limit);
}

export function exceedsOutgoingTransactionLimit({ type, amount, availableBalance, currentTransaction = null } = {}) {
  if (!isOutgoingTransaction(type)) return false;
  const transactionAmount = toFiniteAmount(amount);
  const limit = getOutgoingTransactionLimit(availableBalance, currentTransaction);
  return transactionAmount > limit + 0.000001;
}

export function formatBalanceLimit(value, locale = "pt-BR") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(normalizeAvailableBalance(value));
}

export function buildBalanceLimitMessage(value) {
  return `A transferência não pode ser concluída pois o limite de transação é ${formatBalanceLimit(value)}.`;
}
