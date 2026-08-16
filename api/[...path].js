import { app } from "../backend/server.js";

function normalizeApiPath(req) {
  const currentUrl = req.url || "/";
  if (currentUrl === "/api" || currentUrl.startsWith("/api/")) return;

  const queryIndex = currentUrl.indexOf("?");
  const path = queryIndex === -1 ? currentUrl : currentUrl.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : currentUrl.slice(queryIndex);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  req.url = `/api${normalizedPath}${query}`;
}

export default function vercelHandler(req, res) {
  normalizeApiPath(req);
  return app(req, res);
}

