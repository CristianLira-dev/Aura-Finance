const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const BR_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const BR_MONTH_PATTERN = /^(\d{2})\/(\d{4})$/;

function isValidDateParts(year, month, day) {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year
    && date.getMonth() === month - 1
    && date.getDate() === day;
}

function isValidMonthParts(year, month) {
  return Number.isInteger(year) && year >= 1 && Number.isInteger(month) && month >= 1 && month <= 12;
}

export function parseIsoDate(value) {
  const match = String(value || "").match(ISO_DATE_PATTERN);
  if (!match) return null;

  const [, year, month, day] = match.map(Number);
  return isValidDateParts(year, month, day) ? new Date(year, month - 1, day) : null;
}

export function parseBrDate(value) {
  const match = String(value || "").match(BR_DATE_PATTERN);
  if (!match) return null;

  const [, day, month, year] = match.map(Number);
  return isValidDateParts(year, month, day) ? new Date(year, month - 1, day) : null;
}

export function parseIsoMonth(value) {
  const match = String(value || "").match(ISO_MONTH_PATTERN);
  if (!match) return null;

  const [, year, month] = match.map(Number);
  return isValidMonthParts(year, month) ? new Date(year, month - 1, 1) : null;
}

export function parseBrMonth(value) {
  const match = String(value || "").match(BR_MONTH_PATTERN);
  if (!match) return null;

  const [, month, year] = match.map(Number);
  return isValidMonthParts(year, month) ? new Date(year, month - 1, 1) : null;
}

export function formatIsoDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatBrDate(value) {
  const date = value instanceof Date ? value : parseIsoDate(value);
  if (!date) return "";
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function formatIsoMonth(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatBrMonth(value) {
  const date = value instanceof Date ? value : parseIsoMonth(value);
  if (!date) return "";
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function formatMonthYear(date) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(date);
}

export function formatWeekday(date) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", "");
}

export function createCalendarDays(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousMonthDays = new Date(year, month, 0).getDate();
  const days = [];

  for (let index = startOffset - 1; index >= 0; index -= 1) {
    days.push({ date: new Date(year, month - 1, previousMonthDays - index), outsideMonth: true });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push({ date: new Date(year, month, day), outsideMonth: false });
  }

  let nextDay = 1;
  while (days.length < 42) {
    days.push({ date: new Date(year, month + 1, nextDay), outsideMonth: true });
    nextDay += 1;
  }

  return days;
}

export function isSameCalendarDate(first, second) {
  return Boolean(first && second)
    && first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

export function isSameCalendarMonth(first, second) {
  return Boolean(first && second)
    && first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth();
}
