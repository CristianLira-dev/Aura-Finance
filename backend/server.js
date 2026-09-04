import "dotenv/config";
import cors from "cors";
import express from "express";
import {
  getSupabaseAdmin,
  getSupabasePublic,
  validateSupabaseEnvironment,
  verifySupabaseConnection,
} from "./supabase.js";
import { buildCsv, buildOfx, buildPdf } from "./statement-export.js";
import { normalizeDescription, parseStatement, parseStatementPdf } from "./statement-import.js";
import { analyzeStatementWithOllama, parseTransactionWithOllama } from "./ollama.js";
import { respondIdempotently } from "./idempotency.js";
import { isEmailDeliveryConfigured } from "./email.js";
import {
  completePasswordReset,
  createEmailVerificationChallenge,
  findAuthUserByEmail,
  isEmailVerificationDue,
  normalizeEmail,
  requestPasswordReset,
  verifyEmailCode,
} from "./email-auth.js";
import { registerJointAccountRoutes } from "./joint-account-routes.js";

validateSupabaseEnvironment();

const app = express();
app.disable("etag");
const port = Number(process.env.PORT || 3001);

const normalizeOrigin = (origin) => String(origin || "").trim().replace(/\/$/, "");
const LOCAL_APP_URL = "http://localhost:5173";
const PRODUCTION_APP_URL = "https://aura-finance-system.vercel.app";
const DEFAULT_CORS_ORIGINS = [LOCAL_APP_URL, "http://127.0.0.1:5173", PRODUCTION_APP_URL];
const configuredCorsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map(normalizeOrigin).filter(Boolean)
  : [];
const allowedOrigins = [...new Set([...DEFAULT_CORS_ORIGINS, ...configuredCorsOrigins].map(normalizeOrigin))];
const vercelPreviewOrigin = /^https:\/\/aura-finance-system(?:-[a-z0-9-]+)?\.vercel\.app$/i;
const configuredPublicOrigin = allowedOrigins.find((origin) => /^https?:\/\//i.test(origin) && !/localhost|127\.0\.0\.1/i.test(origin));
const publicAppUrl = normalizeOrigin(process.env.PUBLIC_APP_URL || configuredPublicOrigin || LOCAL_APP_URL);
const isAllowedOrigin = (origin) => {
  const normalizedOrigin = normalizeOrigin(origin);
  return !normalizedOrigin || allowedOrigins.includes(normalizedOrigin) || vercelPreviewOrigin.test(normalizedOrigin);
};

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error("Origem CORS não autorizada."));
  },
  credentials: true,
}));
const MAX_STATEMENT_BYTES = 2 * 1024 * 1024;

app.use(express.json({ limit: "4mb" }));
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const decimal = (value) => Number(value);

function toIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : value;
}

function validMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= 999999999999.99;
}

function validateTransactionInput(body, scheduled = false) {
  const type = body?.type;
  const amount = Number(body?.amount);
  const description = String(body?.description || "").trim();
  const category = String(body?.category || "").trim();
  const notes = String(body?.notes || "").trim();
  const date = toIsoDate(scheduled ? body?.nextDate : body?.date);
  const recurrence = scheduled ? body?.recurrence : null;

  const allowedTypes = scheduled ? ["income", "expense"] : ["income", "expense", "investment"];
  if (!allowedTypes.includes(type)) return "Tipo de transação inválido.";
  if (!validMoney(amount)) return "O valor deve ser maior que zero.";
  if (!description || description.length > 300) return "A descrição deve ter entre 1 e 300 caracteres.";
  if (!category || category.length > 100) return "A categoria deve ter entre 1 e 100 caracteres.";
  if (notes.length > 500) return "As observações devem ter no máximo 500 caracteres.";
  if (!date) return "A data informada é inválida.";
  if (scheduled && !["one-time", "monthly"].includes(recurrence)) return "A recorrência informada é inválida.";

  return null;
}

function databaseError(error) {
  const wrapped = new Error(error?.message || "Falha ao acessar os dados.");
  wrapped.statusCode = error?.code === "PGRST116" ? 404 : 500;
  return wrapped;
}

function serializeTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    amount: decimal(row.amount),
    description: row.description,
    category: row.category,
    notes: row.notes || "",
    date: row.transaction_date,
    createdAt: row.created_at,
  };
}

function statementTransactionKey(transaction) {
  return [
    transaction.date,
    Number(transaction.amount).toFixed(2),
    normalizeDescription(transaction.description),
  ].join("|");
}

function sanitizeImportedTransaction(transaction) {
  return {
    type: transaction?.type,
    amount: transaction?.amount,
    description: transaction?.description,
    category: transaction?.category,
    notes: transaction?.notes,
    date: transaction?.date,
  };
}

function serializeScheduledTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    amount: decimal(row.amount),
    description: row.description,
    category: row.category,
    nextDate: row.next_date,
    recurrence: row.recurrence,
    debitsCount: Number(row.debits_count || 0),
    createdAt: row.created_at,
  };
}

function serializeInvestmentBox(row) {
  return {
    id: row.id,
    name: row.name,
    cdiPercent: decimal(row.cdi_percent),
    amount: decimal(row.amount),
    lastYieldAppliedAt: row.last_yield_applied_at,
    active: true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeActivityLog(row) {
  return {
    id: row.id,
    type: row.type,
    description: row.description,
    category: row.category,
    amount: row.amount === null ? null : decimal(row.amount),
    createdAt: row.created_at,
  };
}

async function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;

  if (!token) return res.status(401).json({ error: "Autenticação obrigatória." });

  const { data, error } = await getSupabasePublic().auth.getUser(token);
  if (error || !data.user) {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }

  req.user = {
    id: data.user.id,
    email: data.user.email,
    name: data.user.user_metadata?.name || data.user.email,
  };
  return next();
}

registerJointAccountRoutes(app, { authenticate, asyncRoute });

app.get("/api/health", asyncRoute(async (_req, res) => {
  await verifySupabaseConnection();
  res.json({ status: "ok", database: "supabase-connected" });
}));

app.post("/api/register", asyncRoute(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!name || name.length > 120) return res.status(400).json({ error: "Informe um nome de até 120 caracteres." });
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 320) return res.status(400).json({ error: "Informe um e-mail válido." });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: "A senha deve ter entre 8 e 128 caracteres." });
  if (!isEmailDeliveryConfigured()) return res.status(503).json({ error: "Configure EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY e os templates do EmailJS para ativar a verificação por e-mail." });

  const { data: created, error: creationError } = await getSupabaseAdmin().auth.admin.createUser({
    email,
    password,
    email_confirm: false,
    user_metadata: { name },
  });
  if (creationError) return res.status(400).json({ error: creationError.message });

  const registeredName = created.user.user_metadata?.name || name;
  const verification = await createEmailVerificationChallenge({
    userId: created.user.id,
    email,
    name: registeredName,
    purpose: "signup",
    sendWelcome: true,
  });

  return res.status(201).json({
    name: registeredName,
    requiresEmailVerification: true,
    verificationEmail: verification.email,
    verificationExpiresAt: verification.expiresAt,
  });
}));

app.post("/api/login", asyncRoute(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !password) return res.status(400).json({ error: "Informe e-mail e senha." });

  const { data, error } = await getSupabasePublic().auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user) {
    return res.status(401).json({ error: error?.message || "E-mail ou senha inválidos." });
  }

  if (await isEmailVerificationDue(data.user.id, data.user.email || email)) {
    if (!isEmailDeliveryConfigured()) return res.status(503).json({ error: "Configure EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY e os templates do EmailJS para ativar a verificação periódica." });
    const verification = await createEmailVerificationChallenge({
      userId: data.user.id,
      email,
      name: data.user.user_metadata?.name || data.user.email,
      purpose: "periodic",
    });
    return res.status(428).json({
      error: "É necessário confirmar seu e-mail novamente.",
      requiresEmailVerification: true,
      verificationEmail: verification.email,
      verificationExpiresAt: verification.expiresAt,
      pendingToken: data.session.access_token,
      name: data.user.user_metadata?.name || data.user.email,
    });
  }

  return res.json({
    token: data.session.access_token,
    name: data.user.user_metadata?.name || data.user.email,
  });
}));

app.post("/api/auth/verify-email", asyncRoute(async (req, res) => {
  const result = await verifyEmailCode({
    email: req.body?.email,
    code: req.body?.code,
  });

  res.json({
    verified: true,
    email: result.email,
    message: "E-mail verificado com sucesso. Agora você pode entrar no AuraFinance.",
  });
}));

app.post("/api/auth/resend-verification", asyncRoute(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const user = await findAuthUserByEmail(email);

  if (!user || !(await isEmailVerificationDue(user.id, user.email || email))) {
    return res.json({ accepted: true, message: "Se necessário, um novo código será enviado." });
  }

  const verification = await createEmailVerificationChallenge({
    userId: user.id,
    email,
    name: user.user_metadata?.name || email,
    purpose: "periodic",
  });

  return res.json({
    accepted: true,
    verificationEmail: verification.email,
    verificationExpiresAt: verification.expiresAt,
    message: "Se necessário, um novo código será enviado.",
  });
}));

app.post("/api/auth/request-password-reset", asyncRoute(async (req, res) => {
  await requestPasswordReset({ email: req.body?.email, publicAppUrl });
  res.json({ accepted: true, message: "Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação." });
}));

app.post("/api/auth/reset-password", asyncRoute(async (req, res) => {
  await completePasswordReset({
    email: req.body?.email_client || req.body?.email,
    tokenHash: req.body?.token_hash || req.body?.tokenHash,
    password: req.body?.password,
  });
  res.json({ updated: true, message: "Senha redefinida com sucesso. Você já pode entrar novamente." });
}));

app.get("/api/auth/verification-status", authenticate, asyncRoute(async (req, res) => {
  if (!(await isEmailVerificationDue(req.user.id, req.user.email))) {
    return res.json({ required: false });
  }

  if (!isEmailDeliveryConfigured()) {
    return res.status(503).json({ error: "Configure EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY e os templates do EmailJS para ativar a verificação periódica." });
  }

  const verification = await createEmailVerificationChallenge({
    userId: req.user.id,
    email: req.user.email,
    name: req.user.name || req.user.email,
    purpose: "periodic",
  });

  return res.status(428).json({
    required: true,
    requiresEmailVerification: true,
    verificationEmail: verification.email,
    verificationExpiresAt: verification.expiresAt,
  });
}));

app.get("/api/transactions", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .select("*")
    .eq("user_id", req.user.id)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw databaseError(error);
  res.json(data.map(serializeTransaction));
}));

app.get("/api/statement/export/:format", authenticate, asyncRoute(async (req, res) => {
  const format = String(req.params.format || "").toLowerCase();
  const from = toIsoDate(req.query.from);
  const to = toIsoDate(req.query.to);

  if (!["csv", "ofx", "pdf"].includes(format)) {
    return res.status(400).json({ error: "Formato de exportação inválido." });
  }
  if (!from || !to || from > to) {
    return res.status(400).json({ error: "Informe um período válido para o extrato." });
  }

  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .select("id, type, amount, description, category, transaction_date")
    .eq("user_id", req.user.id)
    .gte("transaction_date", from)
    .lte("transaction_date", to)
    .order("transaction_date", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw databaseError(error);

  const transactions = data.map(serializeTransaction);
  const range = { from, to };
  const filename = `aura-extrato-${from}-${to}.${format}`;
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (format === "csv") {
    res.type("text/csv; charset=utf-8").send(buildCsv(transactions, range));
    return;
  }
  if (format === "ofx") {
    res.type("application/x-ofx").send(buildOfx(transactions, range));
    return;
  }

  const pdf = await buildPdf(transactions, range);
  res.type("application/pdf").send(pdf);
}));

app.post("/api/statement/import/preview", authenticate, asyncRoute(async (req, res) => {
  const content = typeof req.body?.content === "string" ? req.body.content : "";
  const format = String(req.body?.format || "").trim().toLowerCase();

  if (!content.trim()) return res.status(400).json({ error: "Envie o conteúdo de um arquivo de extrato." });
  if (!["csv", "ofx", "pdf"].includes(format)) return res.status(400).json({ error: "Formato de extrato inválido. Use CSV, OFX ou PDF." });

  let parsed;
  let deterministicError = null;
  let aiSource = content;
  if (format === "pdf") {
    const base64Content = content.replace(/^data:application\/pdf;base64,/i, "").replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Content) || base64Content.length % 4 === 1) {
      return res.status(400).json({ error: "O conteúdo do PDF é inválido." });
    }
    const pdfBuffer = Buffer.from(base64Content, "base64");
    if (pdfBuffer.length < 5 || pdfBuffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return res.status(400).json({ error: "O conteúdo enviado não é um PDF válido." });
    }
    if (pdfBuffer.length > MAX_STATEMENT_BYTES) return res.status(413).json({ error: "O arquivo excede o limite de 2 MB." });
    parsed = await parseStatementPdf(pdfBuffer);
    aiSource = parsed.rawText || "";
  } else {
    if (Buffer.byteLength(content, "utf8") > MAX_STATEMENT_BYTES) return res.status(413).json({ error: "O arquivo excede o limite de 2 MB." });
    try {
      parsed = parseStatement(content, format);
    } catch (error) {
      deterministicError = error;
      parsed = { transactions: [], warnings: [error?.message || "O formato não foi reconhecido pelo parser local."] };
    }
  }

  const aiResult = await analyzeStatementWithOllama(aiSource, format);
  if (aiResult.transactions.length > 0) {
    parsed = {
      ...parsed,
      transactions: aiResult.transactions,
      warnings: aiResult.warnings || [],
    };
  } else if (parsed.transactions.length === 0) {
    const errorMessage = aiResult.warnings?.[0] || deterministicError?.message || "Nenhuma transação válida foi encontrada no extrato.";
    return res.status(422).json({ error: errorMessage, analysis: { provider: "ollama", enabled: aiResult.enabled, model: aiResult.model } });
  }
  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .select("id, type, amount, description, category, transaction_date")
    .eq("user_id", req.user.id);
  if (error) throw databaseError(error);

  const existingKeys = new Map((data || []).map((row) => [
    statementTransactionKey({
      date: row.transaction_date,
      amount: row.amount,
      description: row.description,
    }),
    row.id,
  ]));
  const parsedWarnings = [...(parsed.warnings || []), ...(aiResult.warnings || [])];

  const transactions = parsed.transactions.map((transaction, index) => {
    const key = statementTransactionKey(transaction);
    return {
      ...transaction,
      importId: `import-${index + 1}`,
      isDuplicate: existingKeys.has(key),
      duplicateOf: existingKeys.get(key) || null,
    };
  });

  return res.json({
    sourceFormat: format,
    transactions,
    duplicates: transactions.filter((transaction) => transaction.isDuplicate).map((transaction) => transaction.importId),
    warnings: parsedWarnings,
    analysis: {
      provider: "ollama",
      enabled: aiResult.enabled,
      model: aiResult.model,
      fallback: aiResult.transactions.length === 0,
      needsReviewCount: transactions.filter((transaction) => transaction.aiNeedsReview).length,
    },
  });
}));

app.post("/api/statement/import/confirm", authenticate, asyncRoute(async (req, res) => {
  const requestedTransactions = req.body?.transactions;
  if (!Array.isArray(requestedTransactions)) return res.status(400).json({ error: "Informe a lista de transações a importar." });
  if (requestedTransactions.length === 0) return res.status(400).json({ error: "Selecione ao menos uma transação para importar." });
  if (requestedTransactions.length > 1000) return res.status(400).json({ error: "O limite de importação é de 1.000 transações por operação." });

  const errors = [];
  const rows = requestedTransactions.map((transaction, index) => {
    const sanitized = sanitizeImportedTransaction(transaction);
    const validationError = validateTransactionInput(sanitized);
    if (validationError) errors.push({ index, error: validationError });
    return sanitized;
  });

  if (errors.length > 0) return res.status(400).json({ imported: 0, errors });

  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .insert(rows.map((transaction) => ({
      user_id: req.user.id,
      type: transaction.type,
      amount: Number(transaction.amount),
      description: String(transaction.description).trim(),
      category: String(transaction.category).trim(),
      notes: transaction.notes ? String(transaction.notes).trim().slice(0, 500) : null,
      transaction_date: transaction.date,
    })))
    .select();
  if (error) throw databaseError(error);

  return res.status(201).json({
    imported: data.length,
    errors: [],
    transactions: data.map(serializeTransaction),
  });
}));

app.post("/api/transactions", authenticate, asyncRoute(async (req, res) => {
  return respondIdempotently(req, res, async () => {
    const validationError = validateTransactionInput(req.body);
    if (validationError) return { status: 400, body: { error: validationError } };

    const { type, amount, description, category, notes, date } = req.body;
    const { data, error } = await getSupabaseAdmin()
      .from("transactions")
      .insert({
        user_id: req.user.id,
        type,
        amount: Number(amount),
        description: String(description).trim(),
        category: String(category).trim(),
        notes: notes ? String(notes).trim().slice(0, 500) : null,
        transaction_date: date,
      })
      .select()
      .single();
    if (error) throw databaseError(error);
    return { status: 201, body: serializeTransaction(data) };
  });
}));

app.patch("/api/transactions/:id", authenticate, asyncRoute(async (req, res) => {
  const validationError = validateTransactionInput(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { type, amount, description, category, notes, date } = req.body;
  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .update({
      type,
      amount: Number(amount),
      description: String(description).trim(),
      category: String(category).trim(),
      notes: notes ? String(notes).trim().slice(0, 500) : null,
      transaction_date: date,
    })
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return res.status(404).json({ error: "Transação não encontrada." });
    }
    throw databaseError(error);
  }

  return res.json(serializeTransaction(data));
}));

app.delete("/api/transactions/:id", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .delete()
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select("id")
    .maybeSingle();
  if (error) throw databaseError(error);
  if (!data) return res.status(404).json({ error: "Transação não encontrada." });
  return res.status(204).send();
}));

app.get("/api/scheduled-transactions", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("scheduled_transactions")
    .select("*")
    .eq("user_id", req.user.id)
    .order("next_date", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw databaseError(error);
  res.json(data.map(serializeScheduledTransaction));
}));

app.post("/api/scheduled-transactions", authenticate, asyncRoute(async (req, res) => {
  return respondIdempotently(req, res, async () => {
    const validationError = validateTransactionInput(req.body, true);
    if (validationError) return { status: 400, body: { error: validationError } };

    const { type, amount, description, category, nextDate, recurrence } = req.body;
    const { data, error } = await getSupabaseAdmin()
      .from("scheduled_transactions")
      .insert({
        user_id: req.user.id,
        type,
        amount: Number(amount),
        description: String(description).trim(),
        category: String(category).trim(),
        next_date: nextDate,
        recurrence,
      })
      .select()
      .single();
    if (error) throw databaseError(error);
    return { status: 201, body: serializeScheduledTransaction(data) };
  });
}));

app.patch("/api/scheduled-transactions/:id", authenticate, asyncRoute(async (req, res) => {
  const validationError = validateTransactionInput(req.body, true);
  if (validationError) return res.status(400).json({ error: validationError });

  const { type, amount, description, category, nextDate, recurrence } = req.body;
  const { data, error } = await getSupabaseAdmin()
    .from("scheduled_transactions")
    .update({
      type,
      amount: Number(amount),
      description: String(description).trim(),
      category: String(category).trim(),
      next_date: nextDate,
      recurrence,
    })
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return res.status(404).json({ error: "Agendamento não encontrado." });
    }
    throw databaseError(error);
  }

  return res.json(serializeScheduledTransaction(data));
}));

app.delete("/api/scheduled-transactions/:id", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("scheduled_transactions")
    .delete()
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select("id")
    .maybeSingle();
  if (error) throw databaseError(error);
  if (!data) return res.status(404).json({ error: "Agendamento não encontrado." });
  return res.status(204).send();
}));

app.get("/api/investment-boxes", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("investment_boxes")
    .select("*")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false });
  if (error) throw databaseError(error);
  res.json(data.map(serializeInvestmentBox));
}));

app.post("/api/investment-boxes", authenticate, asyncRoute(async (req, res) => {
  return respondIdempotently(req, res, async () => {
    const name = String(req.body?.name || "").trim();
    const cdiPercent = Number(req.body?.cdiPercent);

    if (!name || name.length > 120) return { status: 400, body: { error: "Informe um nome de até 120 caracteres." } };
    if (!Number.isFinite(cdiPercent) || cdiPercent < 0 || cdiPercent > 10000) {
      return { status: 400, body: { error: "O percentual do CDI é inválido." } };
    }

    const { data, error } = await getSupabaseAdmin()
      .from("investment_boxes")
      .insert({ user_id: req.user.id, name, cdi_percent: cdiPercent })
      .select()
      .single();
    if (error) throw databaseError(error);
    return { status: 201, body: serializeInvestmentBox(data) };
  });
}));

app.patch("/api/investment-boxes/:id/transfer", authenticate, asyncRoute(async (req, res) => {
  return respondIdempotently(req, res, async () => {
    const amount = Number(req.body?.amount);
    if (!validMoney(amount)) return { status: 400, body: { error: "O valor do aporte é inválido." } };

    const { data, error } = await getSupabaseAdmin().rpc("transfer_to_investment_box", {
      p_user_id: req.user.id,
      p_box_id: req.params.id,
      p_amount: amount,
    });
    if (error) {
      if (error.code === "P0002") return { status: 404, body: { error: "Caixinha não encontrada." } };
      if (error.code === "P0001") return { status: 422, body: { error: error.message } };
      throw databaseError(error);
    }
    const row = Array.isArray(data) ? data[0] : data;
    return { status: 200, body: serializeInvestmentBox(row) };
  });
}));


app.get("/api/activity-logs", authenticate, asyncRoute(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from("activity_logs")
    .select("*")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw databaseError(error);
  res.json(data.map(serializeActivityLog));
}));

app.post("/api/transactions/parse", authenticate, asyncRoute(async (req, res) => {
  const description = String(req.body?.description || "").trim();
  if (!description) return res.status(400).json({ error: "Descreva o lançamento para a IA." });
  if (description.length > 500) return res.status(400).json({ error: "A descrição deve ter no máximo 500 caracteres." });

  try {
    const transaction = await parseTransactionWithOllama(description);
    return res.json(transaction);
  } catch (error) {
    if (error?.statusCode) return res.status(error.statusCode).json({ error: error.message });
    throw error;
  }
}));

app.use((error, req, res, next) => {
  void next;
  const status = error?.statusCode || 500;
  if (status >= 500) {
    console.error(`[API] ${req.method} ${req.originalUrl}:`, error);
  }

  const isProduction = process.env.NODE_ENV === "production";
  const message = status === 500 && isProduction
    ? "Erro interno do servidor."
    : (error?.message || "Erro interno do servidor.");
  res.status(status).json({ error: message });
});

export { app };

if (process.env.NODE_ENV !== "test" && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API Aura Finance disponível na porta ${port}.`);
  });
}
