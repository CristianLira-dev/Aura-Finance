const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const MAX_CURRENCY_CENTS = 99_999_999_999_999;

function normalizeCents(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return 0;
  return Math.min(Math.trunc(numericValue), MAX_CURRENCY_CENTS);
}

export function digitsToCents(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? Math.min(Number(digits), MAX_CURRENCY_CENTS) : 0;
}

export function appendDigitToCents(currentCents, digit) {
  const normalizedDigit = String(digit ?? "").replace(/\D/g, "").slice(-1);
  const cents = normalizeCents(currentCents);

  if (!normalizedDigit) return cents;

  return Math.min((cents * 10) + Number(normalizedDigit), MAX_CURRENCY_CENTS);
}

export function appendDigitsToCents(currentCents, value) {
  return String(value ?? "")
    .replace(/\D/g, "")
    .split("")
    .reduce((cents, digit) => appendDigitToCents(cents, digit), normalizeCents(currentCents));
}

export function removeLastDigitFromCents(currentCents) {
  return Math.floor(normalizeCents(currentCents) / 10);
}

export function centsToNumber(cents) {
  return Number(cents || 0) / 100;
}

export function numberToCents(value) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue)
    ? Math.min(Math.max(Math.round(numericValue * 100), 0), MAX_CURRENCY_CENTS)
    : 0;
}

export function formatCurrencyFromCents(cents) {
  return currencyFormatter.format(centsToNumber(cents));
}

export function formatCurrency(value) {
  return formatCurrencyFromCents(numberToCents(value));
}
