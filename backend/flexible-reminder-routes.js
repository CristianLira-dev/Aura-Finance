import { getSupabaseAdmin, getSupabasePublic } from "./supabase.js";
import { respondIdempotently } from "./idempotency.js";

const SCHEDULE_MODE_FIXED = "FIXED_DATE";
const SCHEDULE_MODE_FLEXIBLE = "FLEXIBLE_MONTH";
const STATUS_PENDING = "PENDING";
const STATUS_PAID = "PAID";

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function databaseError(error) {
  const wrapped = new Error(error?.message || "Falha ao acessar os dados.");
  wrapped.statusCode = error?.code === "PGRST116" ? 404 : 500;
  return wrapped;
}

function toIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : value;
}

function toReferenceMonth(value) {
  const normalized = String(value || "").trim();
  if (/^\d{4}-\d{2}$/.test(normalized)) return normalized;
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return normalized.slice(0, 7);
  return null;
}

function toReferenceMonthDate(value) {
  const month = toReferenceMonth(value);
  return month ? `${month}-01` : null;
}

function getCurrentIsoDate(timeZone = "America/Sao_Paulo") {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function validMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= 999999999999.99;
}

function serializeTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    description: row.description,
    category: row.category,
    notes: row.notes || "",
    date: row.transaction_date,
    referenceMonth: row.reference_month ? String(row.reference_month).slice(0, 7) : null,
    status: row.status || STATUS_PAID,
    sourceScheduleId: row.source_schedule_id || null,
    paidAt: row.paid_at || null,
    affectsBalance: row.affects_balance !== false,
    createdAt: row.created_at,
  };
}

function serializeSchedule(row) {
  return {
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    description: row.description,
    category: row.category,
    nextDate: row.next_date,
    recurrence: row.recurrence,
    scheduleMode: row.schedule_mode || SCHEDULE_MODE_FIXED,
    nextReferenceMonth: row.next_reference_month ? String(row.next_reference_month).slice(0, 7) : null,
    debitsCount: Number(row.debits_count || 0),
    createdAt: row.created_at,
  };
}

async function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Autenticação obrigatória." });

  const { data, error } = await getSupabasePublic().auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: "Sessão inválida ou expirada." });

  req.user = {
    id: data.user.id,
    email: data.user.email,
    name: data.user.user_metadata?.name || data.user.email,
  };
  return next();
}

function validateScheduleBase(body) {
  if (!["income", "expense"].includes(body?.type)) return "Tipo de transação inválido.";
  if (!validMoney(body?.amount)) return "O valor deve ser maior que zero.";
  const description = String(body?.description || "").trim();
  const category = String(body?.category || "").trim();
  if (!description || description.length > 300) return "A descrição deve ter entre 1 e 300 caracteres.";
  if (!category || category.length > 100) return "A categoria deve ter entre 1 e 100 caracteres.";
  if (!["one-time", "monthly"].includes(body?.recurrence)) return "A recorrência informada é inválida.";
  return null;
}

function validateFlexibleSchedule(body) {
  const baseError = validateScheduleBase(body);
  if (baseError) return baseError;
  if (body?.type !== "expense") return "Lembretes sem data fixa estão disponíveis apenas para despesas.";
  if (!toReferenceMonth(body?.nextReferenceMonth || body?.referenceMonth)) return "Informe um mês de referência válido.";
  return null;
}

function validateFixedSchedule(body) {
  const baseError = validateScheduleBase(body);
  if (baseError) return baseError;
  if (!toIsoDate(body?.nextDate)) return "A data informada é inválida.";
  return null;
}

function validatePendingReminder(body) {
  if (body?.type !== "expense") return "Somente despesas podem ser criadas como lembretes pendentes.";
  if (!validMoney(body?.amount)) return "O valor deve ser maior que zero.";
  const description = String(body?.description || "").trim();
  const category = String(body?.category || "").trim();
  if (!description || description.length > 300) return "A descrição deve ter entre 1 e 300 caracteres.";
  if (!category || category.length > 100) return "A categoria deve ter entre 1 e 100 caracteres.";
  if (!toReferenceMonth(body?.referenceMonth)) return "Informe um mês de referência válido.";
  if (!String(body?.sourceScheduleId || "").trim()) return "O vínculo com a recorrência é obrigatório.";
  return null;
}

export function registerFlexibleReminderRoutes(app) {
  app.get("/api/financial-transactions", authenticate, asyncRoute(async (req, res) => {
    const { data, error } = await getSupabaseAdmin()
      .from("transactions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });
    if (error) throw databaseError(error);
    return res.json((data || []).map(serializeTransaction));
  }));

  app.get("/api/financial-schedules", authenticate, asyncRoute(async (req, res) => {
    const { data, error } = await getSupabaseAdmin()
      .from("scheduled_transactions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });
    if (error) throw databaseError(error);
    return res.json((data || []).map(serializeSchedule));
  }));

  app.post("/api/reminder-schedules", authenticate, asyncRoute(async (req, res) => {
    return respondIdempotently(req, res, async () => {
      const validationError = validateFlexibleSchedule(req.body);
      if (validationError) return { status: 400, body: { error: validationError } };

      const nextReferenceMonth = toReferenceMonthDate(req.body.nextReferenceMonth || req.body.referenceMonth);
      const { data, error } = await getSupabaseAdmin()
        .from("scheduled_transactions")
        .insert({
          user_id: req.user.id,
          type: "expense",
          amount: Number(req.body.amount),
          description: String(req.body.description).trim(),
          category: String(req.body.category).trim(),
          next_date: null,
          recurrence: req.body.recurrence,
          schedule_mode: SCHEDULE_MODE_FLEXIBLE,
          next_reference_month: nextReferenceMonth,
        })
        .select()
        .single();
      if (error) throw databaseError(error);
      return { status: 201, body: serializeSchedule(data) };
    });
  }));

  app.patch("/api/financial-schedules/:id", authenticate, asyncRoute(async (req, res) => {
    const mode = req.body?.scheduleMode === SCHEDULE_MODE_FLEXIBLE
      ? SCHEDULE_MODE_FLEXIBLE
      : SCHEDULE_MODE_FIXED;
    const validationError = mode === SCHEDULE_MODE_FLEXIBLE
      ? validateFlexibleSchedule(req.body)
      : validateFixedSchedule(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const updatePayload = mode === SCHEDULE_MODE_FLEXIBLE
      ? {
          type: "expense",
          amount: Number(req.body.amount),
          description: String(req.body.description).trim(),
          category: String(req.body.category).trim(),
          next_date: null,
          recurrence: req.body.recurrence,
          schedule_mode: SCHEDULE_MODE_FLEXIBLE,
          next_reference_month: toReferenceMonthDate(req.body.nextReferenceMonth || req.body.referenceMonth),
        }
      : {
          type: req.body.type,
          amount: Number(req.body.amount),
          description: String(req.body.description).trim(),
          category: String(req.body.category).trim(),
          next_date: req.body.nextDate,
          recurrence: req.body.recurrence,
          schedule_mode: SCHEDULE_MODE_FIXED,
          next_reference_month: null,
        };

    const { data, error } = await getSupabaseAdmin()
      .from("scheduled_transactions")
      .update(updatePayload)
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") return res.status(404).json({ error: "Agendamento não encontrado." });
      throw databaseError(error);
    }
    return res.json(serializeSchedule(data));
  }));

  app.patch("/api/reminder-schedules/:id", authenticate, asyncRoute(async (req, res) => {
    const validationError = validateFlexibleSchedule(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const { data, error } = await getSupabaseAdmin()
      .from("scheduled_transactions")
      .update({
        type: "expense",
        amount: Number(req.body.amount),
        description: String(req.body.description).trim(),
        category: String(req.body.category).trim(),
        next_date: null,
        recurrence: req.body.recurrence,
        schedule_mode: SCHEDULE_MODE_FLEXIBLE,
        next_reference_month: toReferenceMonthDate(req.body.nextReferenceMonth || req.body.referenceMonth),
      })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") return res.status(404).json({ error: "Agendamento não encontrado." });
      throw databaseError(error);
    }
    return res.json(serializeSchedule(data));
  }));

  app.post("/api/reminder-transactions", authenticate, asyncRoute(async (req, res) => {
    return respondIdempotently(req, res, async () => {
      const validationError = validatePendingReminder(req.body);
      if (validationError) return { status: 400, body: { error: validationError } };

      const referenceMonth = toReferenceMonthDate(req.body.referenceMonth);
      const sourceScheduleId = String(req.body.sourceScheduleId).trim();
      const insertPayload = {
        user_id: req.user.id,
        type: "expense",
        amount: Number(req.body.amount),
        description: String(req.body.description).trim(),
        category: String(req.body.category).trim(),
        notes: req.body.notes ? String(req.body.notes).trim().slice(0, 500) : null,
        transaction_date: null,
        reference_month: referenceMonth,
        status: STATUS_PENDING,
        source_schedule_id: sourceScheduleId,
        paid_at: null,
      };

      const { data, error } = await getSupabaseAdmin()
        .from("transactions")
        .insert(insertPayload)
        .select()
        .single();

      if (error?.code === "23505") {
        const { data: existing, error: existingError } = await getSupabaseAdmin()
          .from("transactions")
          .select("*")
          .eq("user_id", req.user.id)
          .eq("source_schedule_id", sourceScheduleId)
          .eq("reference_month", referenceMonth)
          .maybeSingle();
        if (existingError) throw databaseError(existingError);
        return { status: 200, body: serializeTransaction(existing) };
      }
      if (error) throw databaseError(error);
      return { status: 201, body: serializeTransaction(data) };
    });
  }));

  app.patch("/api/transactions/:id/pay", authenticate, asyncRoute(async (req, res) => {
    return respondIdempotently(req, res, async () => {
      const { data: existing, error: fetchError } = await getSupabaseAdmin()
        .from("transactions")
        .select("*")
        .eq("id", req.params.id)
        .eq("user_id", req.user.id)
        .maybeSingle();
      if (fetchError) throw databaseError(fetchError);
      if (!existing) return { status: 404, body: { error: "Transação não encontrada." } };

      if ((existing.status || STATUS_PAID) === STATUS_PAID) {
        return { status: 200, body: serializeTransaction(existing) };
      }
      if (existing.type !== "expense") {
        return { status: 400, body: { error: "Somente despesas pendentes podem receber baixa manual." } };
      }

      const paidDate = getCurrentIsoDate();
      const { data, error } = await getSupabaseAdmin()
        .from("transactions")
        .update({
          status: STATUS_PAID,
          transaction_date: paidDate,
          paid_at: new Date().toISOString(),
        })
        .eq("id", req.params.id)
        .eq("user_id", req.user.id)
        .eq("status", STATUS_PENDING)
        .select()
        .maybeSingle();
      if (error) throw databaseError(error);

      if (!data) {
        const { data: refreshed, error: refreshError } = await getSupabaseAdmin()
          .from("transactions")
          .select("*")
          .eq("id", req.params.id)
          .eq("user_id", req.user.id)
          .maybeSingle();
        if (refreshError) throw databaseError(refreshError);
        return { status: refreshed ? 200 : 404, body: refreshed ? serializeTransaction(refreshed) : { error: "Transação não encontrada." } };
      }

      return { status: 200, body: serializeTransaction(data) };
    });
  }));

  app.use((error, req, res, next) => {
    void next;
    const status = error?.statusCode || 500;
    if (status >= 500) console.error(`[API lembretes] ${req.method} ${req.originalUrl}:`, error);
    return res.status(status).json({ error: status >= 500 ? "Erro interno do servidor." : error.message });
  });
}

export {
  SCHEDULE_MODE_FIXED,
  SCHEDULE_MODE_FLEXIBLE,
  STATUS_PENDING,
  STATUS_PAID,
};
