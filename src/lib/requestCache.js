const DEFAULT_TTL_MS = 60 * 1000;
const cache = new Map();
const inFlight = new Map();

const normalizeKey = (key) => String(key || "").trim();
const buildCacheKey = (path, scope = "") => `${normalizeKey(path)}::${normalizeKey(scope)}`;

export function getCacheTtl(path) {
  const normalizedPath = normalizeKey(path);
  if (!normalizedPath) return 0;
  if (normalizedPath.startsWith("/api/statement/export/")) return 0;
  if (normalizedPath.startsWith("/api/statement/import/")) return 0;
  if (normalizedPath.startsWith("/api/auth/")) return 0;
  if (normalizedPath.startsWith("/api/login")) return 0;
  if (normalizedPath.startsWith("/api/register")) return 0;
  if (normalizedPath.startsWith("/api/joint-accounts/search-users")) return 15 * 1000;
  if (normalizedPath.startsWith("/api/joint-accounts")) return 30 * 1000;
  if (normalizedPath === "/api/transactions" || normalizedPath.startsWith("/api/transactions?")) return DEFAULT_TTL_MS;
  if (normalizedPath === "/api/scheduled-transactions" || normalizedPath.startsWith("/api/scheduled-transactions?")) return DEFAULT_TTL_MS;
  if (normalizedPath === "/api/investment-boxes" || normalizedPath.startsWith("/api/investment-boxes?")) return DEFAULT_TTL_MS;
  if (normalizedPath === "/api/activity-logs" || normalizedPath.startsWith("/api/activity-logs?")) return DEFAULT_TTL_MS;
  return 0;
}

function cloneResponse(response) {
  return response.clone ? response.clone() : response;
}

function isSuccessfulResponse(response) {
  return Boolean(response && response.ok && response.status !== 304);
}

export function clearRequestCache(pathPrefix = "") {
  const prefix = normalizeKey(pathPrefix);
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key === prefix || key.startsWith(prefix)) cache.delete(key);
  }
}

export function getCachedResponse(path, scope = "") {
  const key = buildCacheKey(path, scope);
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return cloneResponse(entry.response);
}

export async function fetchWithCache(path, fetcher, { ttlMs = getCacheTtl(path), force = false, scope = "" } = {}) {
  const key = buildCacheKey(path, scope);
  if (!normalizeKey(path) || ttlMs <= 0 || force) return fetcher();

  const cachedResponse = getCachedResponse(path, scope);
  if (cachedResponse) return cachedResponse;

  if (inFlight.has(key)) return cloneResponse(await inFlight.get(key));

  const requestPromise = Promise.resolve().then(fetcher).then((response) => {
    if (isSuccessfulResponse(response)) {
      cache.set(key, { response: cloneResponse(response), expiresAt: Date.now() + ttlMs });
    }
    return response;
  }).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, requestPromise);
  return cloneResponse(await requestPromise);
}

export function invalidateRequestCache(paths = []) {
  const entries = Array.isArray(paths) ? paths : [paths];
  entries.forEach((path) => clearRequestCache(path));
}

export function resetRequestCache() {
  cache.clear();
  inFlight.clear();
}
