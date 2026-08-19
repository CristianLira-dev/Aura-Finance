const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function digitsToCents(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function centsToNumber(cents) {
  return Number(cents || 0) / 100;
}

export function numberToCents(value) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? Math.round(numericValue * 100) : 0;
}

export function formatCurrencyFromCents(cents) {
  return currencyFormatter.format(centsToNumber(cents));
}

export function formatCurrency(value) {
  return formatCurrencyFromCents(numberToCents(value));
}
