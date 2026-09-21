import { validateBalanceMutation } from "./balance-limit.js";

const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const operations = new Map();

function getScopedKey(req) {
  const key = String(req.get("Idempotency-Key") || "").trim();
  const userId = String(req.user?.id || "").trim();
  if (!userId || !key || key.length > 200) return "";
  const route = `${req.method}:${req.baseUrl || ""}${req.path || req.originalUrl || ""}`;
  return `${userId}:${route}:${key}`;
}

function removeExpired(now = Date.now()) {
  for (const [key, entry] of operations) {
    if (now - entry.createdAt >= IDEMPOTENCY_TTL_MS) operations.delete(key);
  }
}

async function executeMutation(req, operation) {
  const balanceGuard = await validateBalanceMutation(req);
  if (balanceGuard) return balanceGuard;
  return operation();
}

/**
 * Executes a mutation once per user and idempotency key during the retention window.
 * The operation must return { status, body } and must not write to the response itself.
 */
export async function respondIdempotently(req, res, operation) {
  const now = Date.now();
  removeExpired(now);
  const scopedKey = getScopedKey(req);

  if (!scopedKey) {
    const result = await executeMutation(req, operation);
    return res.status(result.status || 200).json(result.body);
  }

  const existing = operations.get(scopedKey);
  if (existing && now - existing.createdAt < IDEMPOTENCY_TTL_MS) {
    const result = await existing.promise;
    return res.status(result.status || 200).json(result.body);
  }

  const entry = { createdAt: now };
  entry.promise = Promise.resolve().then(() => executeMutation(req, operation));
  operations.set(scopedKey, entry);

  try {
    const result = await entry.promise;
    return res.status(result.status || 200).json(result.body);
  } catch (error) {
    operations.delete(scopedKey);
    throw error;
  }
}

export function resetIdempotencyStore() {
  operations.clear();
}
