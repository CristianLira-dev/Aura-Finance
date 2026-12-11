import { getSupabaseAdmin } from "./supabase.js";

const STATUS_PENDING = "PENDING";
const OUTGOING_TYPES = new Set(["expense", "investment"]);

function toFiniteAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function normalizeAvailableBalance(value) {
  return Math.max(0, toFiniteAmount(value));
}

export function calculateAvailableBalance({ transactions = [], investmentBoxes = [], excludeTransactionId = null } = {}) {
  let income = 0;
  let expense = 0;
  let investment = 0;

  for (const transaction of transactions) {
    if (excludeTransactionId && String(transaction?.id) === String(excludeTransactionId)) continue;
    if (String(transaction?.status || "PAID").toUpperCase() === STATUS_PENDING) continue;
    if (transaction?.affects_balance === false || transaction?.affectsBalance === false) continue;

    const amount = toFiniteAmount(transaction?.amount);
    if (transaction?.type === "income") income += amount;
    if (transaction?.type === "expense") expense += amount;
    if (transaction?.type === "investment") investment += amount;
  }

  const boxedAmount = investmentBoxes.reduce((total, box) => total + toFiniteAmount(box?.amount), 0);
  return income - expense - investment - boxedAmount;
}

export function formatBalanceLimit(value, locale = "pt-BR") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(normalizeAvailableBalance(value));
}

export function buildBalanceLimitMessage(value) {
  return `A transferência não pode ser concluída pois o limite de transação é ${formatBalanceLimit(value)}.`;
}

async function readUserFinancialState(userId) {
  const admin = getSupabaseAdmin();
  const [transactionsResult, boxesResult] = await Promise.all([
    admin
      .from("transactions")
      .select("id,type,amount,status,affects_balance")
      .eq("user_id", userId),
    admin
      .from("investment_boxes")
      .select("id,amount")
      .eq("user_id", userId),
  ]);

  if (transactionsResult.error) throw transactionsResult.error;
  if (boxesResult.error) throw boxesResult.error;

  return {
    transactions: transactionsResult.data || [],
    investmentBoxes: boxesResult.data || [],
  };
}

export async function getUserAvailableBalance(userId, { excludeTransactionId = null } = {}) {
  const state = await readUserFinancialState(userId);
  return calculateAvailableBalance({ ...state, excludeTransactionId });
}

async function getPendingExpense(userId, transactionId) {
  const { data, error } = await getSupabaseAdmin()
    .from("transactions")
    .select("id,type,amount,status")
    .eq("id", transactionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

function getRequestPath(req) {
  return String(req?.originalUrl || req?.path || "").split("?")[0];
}

export async function validateBalanceMutation(req) {
  const userId = String(req?.user?.id || "").trim();
  if (!userId) return null;

  const path = getRequestPath(req);
  const method = String(req?.method || "").toUpperCase();
  let type = null;
  let amount = 0;

  if (method === "POST" && path === "/api/transactions") {
    type = String(req?.body?.type || "");
    amount = toFiniteAmount(req?.body?.amount);
  } else if (method === "PATCH" && /^\/api\/transactions\/[^/]+\/pay$/.test(path)) {
    const transactionId = path.split("/")[3];
    const transaction = await getPendingExpense(userId, transactionId);
    if (!transaction || String(transaction.status || "PAID").toUpperCase() !== STATUS_PENDING) return null;
    type = transaction.type;
    amount = toFiniteAmount(transaction.amount);
  } else {
    return null;
  }

  if (!OUTGOING_TYPES.has(type) || amount <= 0) return null;

  const availableBalance = await getUserAvailableBalance(userId);
  if (amount <= availableBalance + 0.000001) return null;

  return {
    status: 422,
    body: {
      error: buildBalanceLimitMessage(availableBalance),
      code: "INSUFFICIENT_BALANCE",
      availableBalance: normalizeAvailableBalance(availableBalance),
    },
  };
}
