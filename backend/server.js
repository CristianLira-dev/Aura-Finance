import "dotenv/config";
import cors from "cors";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDb, verifyDatabaseConnection } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const tokenSecret = process.env.JWT_SECRET;

if (!tokenSecret) {
  throw new Error("JWT_SECRET não está configurada.");
}

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const decimal = (value) => Number(value);

function toIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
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
  const date = toIsoDate(scheduled ? body?.nextDate : body?.date);
  const recurrence = scheduled ? body?.recurrence : null;

  if (!["income", "expense"].includes(type)) return "Tipo de transação inválido.";
  if (!validMoney(amount)) return "O valor deve ser maior que zero.";
  if (!description || description.length > 300) return "A descrição deve ter entre 1 e 300 caracteres.";
  if (!category || category.length > 100) return "A categoria deve ter entre 1 e 100 caracteres.";
  if (!date) return "A data informada é inválida.";
  if (scheduled && !["one-time", "monthly"].includes(recurrence)) {
    return "A recorrência informada é inválida.";
  }

  return null;
}

function createAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    tokenSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" },
  );
}

function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Autenticação obrigatória." });
  }

  try {
    const payload = jwt.verify(token, tokenSecret);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    return next();
  } catch {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }
}

function serializeTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    amount: decimal(row.amount),
    description: row.description,
    category: row.category,
    date: row.date instanceof Date ? row.date.toISOString().slice(0, 10) : row.date,
    createdAt: row.createdAt,
  };
}

function serializeScheduledTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    amount: decimal(row.amount),
    description: row.description,
    category: row.category,
    nextDate: row.nextDate instanceof Date ? row.nextDate.toISOString().slice(0, 10) : row.nextDate,
    recurrence: row.recurrence,
    createdAt: row.createdAt,
  };
}

function serializeInvestmentBox(row) {
  return {
    id: row.id,
    name: row.name,
    cdiPercent: decimal(row.cdiPercent),
    amount: decimal(row.amount),
    active: true,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function serializeActivityLog(row) {
  return {
    id: row.id,
    type: row.type,
    description: row.description,
    category: row.category,
    amount: row.amount === null ? null : decimal(row.amount),
    createdAt: row.createdAt,
  };
}

app.get("/api/health", asyncRoute(async (_req, res) => {
  await verifyDatabaseConnection();
  res.json({ status: "ok", database: "connected" });
}));

app.post("/api/register", asyncRoute(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!name || name.length > 120) {
    return res.status(400).json({ error: "Informe um nome de até 120 caracteres." });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 320) {
    return res.status(400).json({ error: "Informe um e-mail válido." });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: "A senha deve ter entre 8 e 128 caracteres." });
  }

  const sql = getDb();
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const [user] = await sql`
      INSERT INTO users (name, email, password_hash)
      VALUES (${name}, ${email}, ${passwordHash})
      RETURNING id, name, email
    `;

    return res.status(201).json({ token: createAccessToken(user), name: user.name });
  } catch (error) {
    if (error?.code === "23505") {
      return res.status(409).json({ error: "Já existe uma conta com este e-mail." });
    }
    throw error;
  }
}));

app.post("/api/login", asyncRoute(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !password) {
    return res.status(400).json({ error: "Informe e-mail e senha." });
  }

  const sql = getDb();
  const [user] = await sql`
    SELECT id, name, email, password_hash AS "passwordHash"
    FROM users
    WHERE email = ${email}
    LIMIT 1
  `;

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "E-mail ou senha inválidos." });
  }

  return res.json({ token: createAccessToken(user), name: user.name });
}));

app.get("/api/transactions", authenticate, asyncRoute(async (req, res) => {
  const sql = getDb();
  const rows = await sql`
    SELECT id, type, amount, description, category,
      transaction_date AS "date", created_at AS "createdAt"
    FROM transactions
    WHERE user_id = ${req.user.id}
    ORDER BY transaction_date DESC, created_at DESC
  `;
  res.json(rows.map(serializeTransaction));
}));

app.post("/api/transactions", authenticate, asyncRoute(async (req, res) => {
  const validationError = validateTransactionInput(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { type, amount, description, category, date } = req.body;
  const sql = getDb();
  const [row] = await sql`
    INSERT INTO transactions (user_id, type, amount, description, category, transaction_date)
    VALUES (${req.user.id}, ${type}, ${Number(amount)}, ${String(description).trim()}, ${String(category).trim()}, ${date})
    RETURNING id, type, amount, description, category,
      transaction_date AS "date", created_at AS "createdAt"
  `;

  res.status(201).json(serializeTransaction(row));
}));

app.delete("/api/transactions/:id", authenticate, asyncRoute(async (req, res) => {
  const sql = getDb();
  const deleted = await sql`
    DELETE FROM transactions
    WHERE id = ${req.params.id} AND user_id = ${req.user.id}
    RETURNING id
  `;

  if (!deleted.length) return res.status(404).json({ error: "Transação não encontrada." });
  return res.status(204).send();
}));

app.get("/api/scheduled-transactions", authenticate, asyncRoute(async (req, res) => {
  const sql = getDb();
  const rows = await sql`
    SELECT id, type, amount, description, category,
      next_date AS "nextDate", recurrence, created_at AS "createdAt"
    FROM scheduled_transactions
    WHERE user_id = ${req.user.id}
    ORDER BY next_date ASC, created_at DESC
  `;
  res.json(rows.map(serializeScheduledTransaction));
}));

app.post("/api/scheduled-transactions", authenticate, asyncRoute(async (req, res) => {
  const validationError = validateTransactionInput(req.body, true);
  if (validationError) return res.status(400).json({ error: validationError });

  const { type, amount, description, category, nextDate, recurrence } = req.body;
  const sql = getDb();
  const [row] = await sql`
    INSERT INTO scheduled_transactions (
      user_id, type, amount, description, category, next_date, recurrence
    ) VALUES (
      ${req.user.id}, ${type}, ${Number(amount)}, ${String(description).trim()},
      ${String(category).trim()}, ${nextDate}, ${recurrence}
    )
    RETURNING id, type, amount, description, category,
      next_date AS "nextDate", recurrence, created_at AS "createdAt"
  `;

  res.status(201).json(serializeScheduledTransaction(row));
}));

app.get("/api/investment-boxes", authenticate, asyncRoute(async (req, res) => {
  const sql = getDb();
  const rows = await sql`
    SELECT id, name, cdi_percent AS "cdiPercent", amount,
      created_at AS "createdAt", updated_at AS "updatedAt"
    FROM investment_boxes
    WHERE user_id = ${req.user.id}
    ORDER BY created_at DESC
  `;
  res.json(rows.map(serializeInvestmentBox));
}));

app.post("/api/investment-boxes", authenticate, asyncRoute(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const cdiPercent = Number(req.body?.cdiPercent);

  if (!name || name.length > 120) {
    return res.status(400).json({ error: "Informe um nome de até 120 caracteres." });
  }
  if (!Number.isFinite(cdiPercent) || cdiPercent < 0 || cdiPercent > 10000) {
    return res.status(400).json({ error: "O percentual do CDI é inválido." });
  }

  const sql = getDb();
  const [row] = await sql.begin(async (transaction) => {
    const [box] = await transaction`
      INSERT INTO investment_boxes (user_id, name, cdi_percent)
      VALUES (${req.user.id}, ${name}, ${cdiPercent})
      RETURNING id, name, cdi_percent AS "cdiPercent", amount,
        created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    await transaction`
      INSERT INTO activity_logs (user_id, type, description, category)
      VALUES (${req.user.id}, 'box-created', ${name}, 'Caixinha criada')
    `;
    return [box];
  });

  res.status(201).json(serializeInvestmentBox(row));
}));

app.patch("/api/investment-boxes/:id/transfer", authenticate, asyncRoute(async (req, res) => {
  const amount = Number(req.body?.amount);
  if (!validMoney(amount)) return res.status(400).json({ error: "O valor do aporte é inválido." });

  const sql = getDb();
  const updatedBox = await sql.begin(async (transaction) => {
    const boxes = await transaction`
      SELECT id, name, amount
      FROM investment_boxes
      WHERE user_id = ${req.user.id}
      ORDER BY id
      FOR UPDATE
    `;
    const target = boxes.find((box) => box.id === req.params.id);
    if (!target) {
      const error = new Error("Caixinha não encontrada.");
      error.statusCode = 404;
      throw error;
    }

    const [totals] = await transaction`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
      FROM transactions
      WHERE user_id = ${req.user.id}
    `;
    const alreadyInvested = boxes.reduce((total, box) => total + decimal(box.amount), 0);
    const availableBalance = decimal(totals.income) - decimal(totals.expense) - alreadyInvested;

    if (amount > availableBalance) {
      const error = new Error("O valor informado é maior que o saldo disponível.");
      error.statusCode = 422;
      throw error;
    }

    const [box] = await transaction`
      UPDATE investment_boxes
      SET amount = amount + ${amount}, updated_at = NOW()
      WHERE id = ${target.id} AND user_id = ${req.user.id}
      RETURNING id, name, cdi_percent AS "cdiPercent", amount,
        created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    await transaction`
      INSERT INTO activity_logs (user_id, type, description, category, amount)
      VALUES (
        ${req.user.id}, 'investment-transfer', ${`Aporte em ${target.name}`},
        'Transferência para investimento', ${amount}
      )
    `;

    return box;
  });

  res.json(serializeInvestmentBox(updatedBox));
}));

app.get("/api/activity-logs", authenticate, asyncRoute(async (req, res) => {
  const sql = getDb();
  const rows = await sql`
    SELECT id, type, description, category, amount, created_at AS "createdAt"
    FROM activity_logs
    WHERE user_id = ${req.user.id}
    ORDER BY created_at DESC
    LIMIT 100
  `;
  res.json(rows.map(serializeActivityLog));
}));

app.post("/api/transactions/parse", authenticate, (_req, res) => {
  res.status(501).json({ error: "A interpretação por IA ainda não está configurada." });
});

app.use((error, _req, res, next) => {
  void next;
  const status = error?.statusCode || 500;
  if (status >= 500) console.error("Erro na API:", error);
  res.status(status).json({ error: status === 500 ? "Erro interno do servidor." : error.message });
});

export { app };

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => {
    console.log(`API Aura Finance disponível na porta ${port}.`);
  });
}
