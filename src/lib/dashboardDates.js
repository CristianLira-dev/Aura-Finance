import { formatReferenceMonth, getReferenceMonth, SCHEDULE_MODE } from "./transactions";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value) {
  const normalized = String(value || "").trim();
  if (!ISO_DATE_PATTERN.test(normalized)) return null;

  const date = new Date(`${normalized}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getScheduledSortTimestamp(schedule) {
  if (schedule?.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH) {
    const referenceMonth = getReferenceMonth(schedule?.nextReferenceMonth);
    const date = referenceMonth ? parseIsoDate(`${referenceMonth}-01`) : null;
    return date ? date.getTime() : Number.POSITIVE_INFINITY;
  }

  const date = parseIsoDate(schedule?.nextDate);
  return date ? date.getTime() : Number.POSITIVE_INFINITY;
}

export function formatScheduledDate(schedule, dateFormatter) {
  if (schedule?.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH) {
    return formatReferenceMonth(schedule?.nextReferenceMonth);
  }

  const date = parseIsoDate(schedule?.nextDate);
  if (!date) return "Data não informada";
  return typeof dateFormatter?.format === "function"
    ? dateFormatter.format(date)
    : new Intl.DateTimeFormat("pt-BR").format(date);
}

export function formatTransactionDate(value, dateFormatter) {
  const date = parseIsoDate(value);
  if (!date) return "Data não informada";
  return typeof dateFormatter?.format === "function"
    ? dateFormatter.format(date)
    : new Intl.DateTimeFormat("pt-BR").format(date);
}
