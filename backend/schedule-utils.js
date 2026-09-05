export function getTodayIsoDate(date = new Date(), timeZone = "America/Sao_Paulo") {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addMonthsToIsoDate(value, amount = 1) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const firstDayOfTargetMonth = new Date(Date.UTC(year, month - 1 + amount, 1));
  if (Number.isNaN(firstDayOfTargetMonth.getTime())) return null;

  const targetYear = firstDayOfTargetMonth.getUTCFullYear();
  const targetMonth = firstDayOfTargetMonth.getUTCMonth();
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDayOfTargetMonth);

  return [
    String(targetYear).padStart(4, "0"),
    String(targetMonth + 1).padStart(2, "0"),
    String(targetDay).padStart(2, "0"),
  ].join("-");
}

export function isPastIsoDate(value, today = getTodayIsoDate()) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && value < today;
}
