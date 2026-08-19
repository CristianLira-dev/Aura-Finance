const LOCAL_API_BASE = "http://localhost:3001";
const PRODUCTION_API_BASE = "https://aura-finance-3js8.onrender.com";

export function normalizeApiBase(configuredBase, { hostname = "localhost" } = {}) {
  const normalizedHostname = String(hostname || "localhost").toLowerCase();
  const isLocalPage = normalizedHostname === "localhost" || normalizedHostname === "127.0.0.1";
  const base = String(configuredBase || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  if (!base) return isLocalPage ? LOCAL_API_BASE : PRODUCTION_API_BASE;

  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base);

  if (isLocalApi && !isLocalPage) return PRODUCTION_API_BASE;
  return base;
}

export function getApiBase() {
  const hostname = typeof window === "undefined" ? "localhost" : window.location.hostname;
  return normalizeApiBase(import.meta.env.VITE_API_URL, { hostname });
}

export { LOCAL_API_BASE, PRODUCTION_API_BASE };
