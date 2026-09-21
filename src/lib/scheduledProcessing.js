const DEFAULT_TIME_ZONE = "America/Sao_Paulo";
const MAX_CATCH_UP_OCCURRENCES = 600;
const AUTO_SCHEDULE_PREFIX = "[aura:auto-scheduled]";
const FLEXIBLE_REMINDER_NOTE = "[aura:flexible-reminder]";
const SCHEDULE_MODE_FLEXIBLE = "FLEXIBLE_MONTH";

function normalizeApiBase(apiBase = "") {
  return String(apiBase || "").replace(/\/$/, "");
}

async function readJson(response, fallbackMessage) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || fallbackMessage);
  return payload;
}

export function getCurrentIsoDate(date = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addMonthsKeepingDay(value, amount = 1, anchorDay) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const targetAnchorDay = Number(anchorDay || day);
  const firstTargetDay = new Date(Date.UTC(year, month - 1 + amount, 1));
  if (Number.isNaN(firstTargetDay.getTime())) return null;

  const targetYear = firstTargetDay.getUTCFullYear();
  const targetMonth = firstTargetDay.getUTCMonth();
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(targetAnchorDay, lastDay);

  return [
    String(targetYear).padStart(4, "0"),
    String(targetMonth + 1).padStart(2, "0"),
    String(targetDay).padStart(2, "0"),
  ].join("-");
}

export function addMonthsToReferenceMonth(value, amount = 1) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) return null;
  const [year, month] = value.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + amount, 1));
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function buildScheduledDuePlan(schedule, today = getCurrentIsoDate()) {
  const nextDate = String(schedule?.nextDate || schedule?.next_date || "");
  const recurrence = schedule?.recurrence;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate) || nextDate > today) {
    return { dueDates: [], nextDate, completed: false };
  }

  if (recurrence === "one-time") {
    return { dueDates: [nextDate], nextDate: null, completed: true };
  }

  if (recurrence !== "monthly") {
    return { dueDates: [], nextDate, completed: false };
  }

  const anchorDay = Number(nextDate.slice(8, 10));
  const dueDates = [];
  let cursor = nextDate;

  while (cursor <= today) {
    dueDates.push(cursor);
    if (dueDates.length > MAX_CATCH_UP_OCCURRENCES) {
      throw new Error("Há cobranças recorrentes antigas demais para processar automaticamente.");
    }
    cursor = addMonthsKeepingDay(cursor, 1, anchorDay);
    if (!cursor) throw new Error("Não foi possível calcular a próxima cobrança recorrente.");
  }

  return { dueDates, nextDate: cursor, completed: false };
}

export function buildFlexibleReminderPlan(schedule, today = getCurrentIsoDate()) {
  const currentMonth = String(today).slice(0, 7);
  const nextReferenceMonth = String(schedule?.nextReferenceMonth || schedule?.next_reference_month || "").slice(0, 7);
  const recurrence = schedule?.recurrence;

  if (!/^\d{4}-\d{2}$/.test(nextReferenceMonth) || nextReferenceMonth > currentMonth) {
    return { referenceMonths: [], nextReferenceMonth, completed: false };
  }

  if (recurrence === "one-time") {
    return { referenceMonths: [nextReferenceMonth], nextReferenceMonth: null, completed: true };
  }

  if (recurrence !== "monthly") {
    return { referenceMonths: [], nextReferenceMonth, completed: false };
  }

  const referenceMonths = [];
  let cursor = nextReferenceMonth;
  while (cursor <= currentMonth) {
    referenceMonths.push(cursor);
    if (referenceMonths.length > MAX_CATCH_UP_OCCURRENCES) {
      throw new Error("Há lembretes recorrentes antigos demais para processar automaticamente.");
    }
    cursor = addMonthsToReferenceMonth(cursor, 1);
    if (!cursor) throw new Error("Não foi possível calcular o próximo mês do lembrete.");
  }

  return { referenceMonths, nextReferenceMonth: cursor, completed: false };
}

export function getAutomaticScheduleMarker(scheduleId, dueDate) {
  return `${AUTO_SCHEDULE_PREFIX}:${scheduleId}:${dueDate}`;
}

function getFlexibleReminderKey(scheduleId, referenceMonth) {
  return `${String(scheduleId)}:${referenceMonth}`;
}

export async function processScheduledTransactionsOnLogin({
  apiBase = "",
  token,
  currentDate,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!token) throw new Error("A sessão é necessária para atualizar os lançamentos programados.");
  if (typeof fetchImpl !== "function") throw new Error("Não foi possível acessar o serviço de lançamentos.");

  const base = normalizeApiBase(apiBase);
  const today = currentDate || getCurrentIsoDate();
  const headers = { Authorization: `Bearer ${token}`, "Cache-Control": "no-cache" };

  const [scheduledResponse, transactionsResponse] = await Promise.all([
    fetchImpl(`${base}/api/financial-schedules?_login=${encodeURIComponent(today)}`, {
      headers,
      credentials: "include",
      cache: "no-store",
    }),
    fetchImpl(`${base}/api/financial-transactions?_login=${encodeURIComponent(today)}`, {
      headers,
      credentials: "include",
      cache: "no-store",
    }),
  ]);

  const schedules = await readJson(scheduledResponse, "Não foi possível carregar os lançamentos programados.");
  const transactions = await readJson(transactionsResponse, "Não foi possível conferir os lançamentos já processados.");
  const transactionList = Array.isArray(transactions) ? transactions : [];
  const existingMarkers = new Set(
    transactionList
      .map((transaction) => String(transaction?.notes || "").trim())
      .filter((notes) => notes.startsWith(AUTO_SCHEDULE_PREFIX)),
  );
  const existingFlexibleReminders = new Set(
    transactionList
      .filter((transaction) => transaction?.sourceScheduleId && transaction?.referenceMonth)
      .map((transaction) => getFlexibleReminderKey(transaction.sourceScheduleId, transaction.referenceMonth)),
  );

  const summary = {
    date: today,
    processed: 0,
    incomes: 0,
    expenses: 0,
    remindersCreated: 0,
    schedulesUpdated: 0,
    insufficientFunds: 0,
  };

  for (const schedule of Array.isArray(schedules) ? schedules : []) {
    const isFlexible = schedule?.scheduleMode === SCHEDULE_MODE_FLEXIBLE;

    if (isFlexible) {
      const plan = buildFlexibleReminderPlan(schedule, today);
      if (!plan.referenceMonths.length) continue;

      for (const referenceMonth of plan.referenceMonths) {
        const reminderKey = getFlexibleReminderKey(schedule.id, referenceMonth);
        if (existingFlexibleReminders.has(reminderKey)) continue;

        const reminderResponse = await fetchImpl(`${base}/api/reminder-transactions`, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            "Idempotency-Key": `reminder-${schedule.id}-${referenceMonth}`,
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            type: "expense",
            amount: Number(schedule.amount),
            description: schedule.description || schedule.category || "Despesa recorrente",
            category: schedule.category || "Recorrente",
            notes: `${FLEXIBLE_REMINDER_NOTE}:${schedule.id}:${referenceMonth}`,
            referenceMonth,
            sourceScheduleId: schedule.id,
          }),
        });
        await readJson(reminderResponse, "Não foi possível criar um lembrete mensal pendente.");
        existingFlexibleReminders.add(reminderKey);
        summary.remindersCreated += 1;
      }

      if (plan.completed) {
        const deleteResponse = await fetchImpl(`${base}/api/scheduled-transactions/${schedule.id}`, {
          method: "DELETE",
          headers,
          credentials: "include",
          cache: "no-store",
        });
        if (!deleteResponse.ok && deleteResponse.status !== 404) {
          await readJson(deleteResponse, "Não foi possível concluir o lembrete programado.");
        }
      } else {
        const updateResponse = await fetchImpl(`${base}/api/reminder-schedules/${schedule.id}`, {
          method: "PATCH",
          headers: { ...headers, "Content-Type": "application/json" },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            type: "expense",
            amount: Number(schedule.amount),
            description: schedule.description || schedule.category || "Despesa recorrente",
            category: schedule.category || "Recorrente",
            nextReferenceMonth: plan.nextReferenceMonth,
            recurrence: schedule.recurrence,
            scheduleMode: SCHEDULE_MODE_FLEXIBLE,
          }),
        });
        await readJson(updateResponse, "Não foi possível atualizar o próximo mês do lembrete.");
      }

      summary.schedulesUpdated += 1;
      continue;
    }

    const plan = buildScheduledDuePlan(schedule, today);
    if (!plan.dueDates.length) continue;
    let blockedByBalance = false;

    for (const dueDate of plan.dueDates) {
      const marker = getAutomaticScheduleMarker(schedule.id, dueDate);
      if (!existingMarkers.has(marker)) {
        const transactionResponse = await fetchImpl(`${base}/api/transactions`, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            "Idempotency-Key": `scheduled-${schedule.id}-${dueDate}`,
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            type: schedule.type,
            amount: Number(schedule.amount),
            description: schedule.description || schedule.category || (schedule.type === "income" ? "Receita recorrente" : "Despesa recorrente"),
            category: schedule.category || "Recorrente",
            notes: marker,
            date: dueDate,
          }),
        });

        if (transactionResponse.status === 422) {
          const payload = await transactionResponse.json().catch(() => ({}));
          if (payload.code === "INSUFFICIENT_BALANCE") {
            summary.insufficientFunds += 1;
            blockedByBalance = true;
            break;
          }
          throw new Error(payload.error || "Não foi possível processar um lançamento programado.");
        }

        await readJson(transactionResponse, "Não foi possível processar um lançamento programado.");
        existingMarkers.add(marker);
      }

      summary.processed += 1;
      if (schedule.type === "income") summary.incomes += 1;
      if (schedule.type === "expense") summary.expenses += 1;
    }

    if (blockedByBalance) continue;

    if (plan.completed) {
      const deleteResponse = await fetchImpl(`${base}/api/scheduled-transactions/${schedule.id}`, {
        method: "DELETE",
        headers,
        credentials: "include",
        cache: "no-store",
      });
      if (!deleteResponse.ok && deleteResponse.status !== 404) {
        await readJson(deleteResponse, "Não foi possível concluir o lançamento programado.");
      }
    } else {
      const updateResponse = await fetchImpl(`${base}/api/scheduled-transactions/${schedule.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({
          type: schedule.type,
          amount: Number(schedule.amount),
          description: schedule.description || schedule.category || (schedule.type === "income" ? "Receita recorrente" : "Despesa recorrente"),
          category: schedule.category || "Recorrente",
          nextDate: plan.nextDate,
          recurrence: schedule.recurrence,
        }),
      });
      await readJson(updateResponse, "Não foi possível atualizar a próxima data do lançamento programado.");
    }

    summary.schedulesUpdated += 1;
  }

  return summary;
}

export { AUTO_SCHEDULE_PREFIX, FLEXIBLE_REMINDER_NOTE };
