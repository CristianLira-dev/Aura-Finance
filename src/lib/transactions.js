export const TRANSACTION_STATUS = Object.freeze({
  PENDING: "PENDING",
  PAID: "PAID",
});

export const SCHEDULE_MODE = Object.freeze({
  FIXED_DATE: "FIXED_DATE",
  FLEXIBLE_MONTH: "FLEXIBLE_MONTH",
});

export function getTransactionStatus(transaction) {
  const status = String(transaction?.status || TRANSACTION_STATUS.PAID).toUpperCase();
  return status === TRANSACTION_STATUS.PENDING ? TRANSACTION_STATUS.PENDING : TRANSACTION_STATUS.PAID;
}

export function isPendingTransaction(transaction) {
  return getTransactionStatus(transaction) === TRANSACTION_STATUS.PENDING;
}

export function isFinanciallyEffectiveTransaction(transaction) {
  return !isPendingTransaction(transaction);
}

export function getReferenceMonth(value) {
  const raw = typeof value === "string"
    ? value
    : value?.referenceMonth || value?.nextReferenceMonth || value?.date || "";
  const normalized = String(raw || "").trim();
  if (/^\d{4}-\d{2}$/.test(normalized)) return normalized;
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return normalized.slice(0, 7);
  return null;
}

export function formatReferenceMonth(value, locale = "pt-BR") {
  const referenceMonth = getReferenceMonth(value);
  if (!referenceMonth) return "Mês não informado";
  const [year, month] = referenceMonth.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, 1)));
}
