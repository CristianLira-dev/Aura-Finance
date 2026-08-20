<<<<<<< HEAD
export function normalizeApiBase(configuredBase, { hostname = "localhost" } = {}) {
  const isLocalPage = hostname === "localhost" || hostname === "127.0.0.1";
=======
const LOCAL_API_BASE = "http://localhost:3001";
const PRODUCTION_API_BASE = "https://aura-finance-3js8.onrender.com";

export function normalizeApiBase(configuredBase, { hostname = "localhost" } = {}) {
  const normalizedHostname = String(hostname || "localhost").toLowerCase();
  const isLocalPage = normalizedHostname === "localhost" || normalizedHostname === "127.0.0.1";
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  const base = String(configuredBase || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

<<<<<<< HEAD
  if (!base) return isLocalPage ? "http://localhost:3001" : "";

  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base);

  return isLocalApi && !isLocalPage ? "" : base;
=======
  if (!base) return isLocalPage ? LOCAL_API_BASE : PRODUCTION_API_BASE;

  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base);

  if (isLocalApi && !isLocalPage) return PRODUCTION_API_BASE;
  return base;
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
}

export function getApiBase() {
  const hostname = typeof window === "undefined" ? "localhost" : window.location.hostname;
  return normalizeApiBase(import.meta.env.VITE_API_URL, { hostname });
}
<<<<<<< HEAD
=======

export { LOCAL_API_BASE, PRODUCTION_API_BASE };
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
