export function normalizeApiBase(configuredBase, { hostname = "localhost" } = {}) {
  const isLocalPage = hostname === "localhost" || hostname === "127.0.0.1";
  const base = String(configuredBase || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  if (!base) return isLocalPage ? "http://localhost:3001" : "";

  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base);

  return isLocalApi && !isLocalPage ? "" : base;
}

export function getApiBase() {
  const hostname = typeof window === "undefined" ? "localhost" : window.location.hostname;
  return normalizeApiBase(import.meta.env.VITE_API_URL, { hostname });
}
