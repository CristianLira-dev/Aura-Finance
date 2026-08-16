export function normalizeApiBase(configuredBase, { hostname = "localhost" } = {}) {
  const base = String(configuredBase || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  if (!base) return "";

  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base);
  const isLocalPage = hostname === "localhost" || hostname === "127.0.0.1";

  return isLocalApi && !isLocalPage ? "" : base;
}

export function getApiBase() {
  const hostname = typeof window === "undefined" ? "localhost" : window.location.hostname;
  return normalizeApiBase(import.meta.env.VITE_API_URL, { hostname });
}
