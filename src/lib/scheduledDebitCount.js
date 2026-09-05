const AUTO_SCHEDULE_PREFIX = "[aura:auto-scheduled]";
const IMMEDIATE_RECURRING_NOTE = "Lançamento gerado automaticamente a partir de uma conta recorrente.";

function normalizeText(value) {
  return String(value ?? "").trim().toLocaleLowerCase("pt-BR");
}

function sameAmount(left, right) {
  const leftAmount = Number(left);
  const rightAmount = Number(right);
  return Number.isFinite(leftAmount) && Number.isFinite(rightAmount) && Math.abs(leftAmount - rightAmount) < 0.005;
}

function matchesImmediateRecurringTransaction(schedule, transaction) {
  if (String(transaction?.notes || "").trim() !== IMMEDIATE_RECURRING_NOTE) return false;
  if (transaction?.type !== schedule?.type) return false;
  if (!sameAmount(transaction?.amount, schedule?.amount)) return false;
  if (normalizeText(transaction?.description) !== normalizeText(schedule?.description)) return false;
  if (normalizeText(transaction?.category) !== normalizeText(schedule?.category)) return false;
  return true;
}

export function countScheduledRealizedTransactions(schedule, transactions = []) {
  const persistedCount = Number.isFinite(Number(schedule?.debitsCount))
    ? Math.max(0, Number(schedule.debitsCount))
    : 0;
  const scheduleId = String(schedule?.id || "").trim();
  const automaticMarkerPrefix = scheduleId ? `${AUTO_SCHEDULE_PREFIX}:${scheduleId}:` : "";

  let automaticCount = 0;
  let flexiblePaidCount = 0;
  let hasImmediateRecurringEntry = false;

  for (const transaction of Array.isArray(transactions) ? transactions : []) {
    const notes = String(transaction?.notes || "").trim();
    if (automaticMarkerPrefix && notes.startsWith(automaticMarkerPrefix)) {
      automaticCount += 1;
      continue;
    }

    if (
      scheduleId
      && String(transaction?.sourceScheduleId || "") === scheduleId
      && String(transaction?.status || "PAID").toUpperCase() === "PAID"
    ) {
      flexiblePaidCount += 1;
      continue;
    }

    if (!hasImmediateRecurringEntry && matchesImmediateRecurringTransaction(schedule, transaction)) {
      hasImmediateRecurringEntry = true;
    }
  }

  const observedCount = automaticCount + flexiblePaidCount + (hasImmediateRecurringEntry ? 1 : 0);
  return Math.max(persistedCount, observedCount);
}

export { AUTO_SCHEDULE_PREFIX, IMMEDIATE_RECURRING_NOTE };
