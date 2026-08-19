import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-for-auth-contracts";

let app;

beforeAll(async () => {
  ({ app } = await import("../backend/server.js"));
});

describe("API de dados financeiros", () => {
  const protectedEndpoints = [
    ["get", "/api/transactions"],
    ["get", "/api/statement/export/csv?from=2026-08-01&to=2026-08-14"],
    ["post", "/api/statement/import/preview"],
    ["post", "/api/statement/import/confirm"],
    ["post", "/api/transactions"],
    ["patch", "/api/transactions/00000000-0000-0000-0000-000000000000"],
    ["delete", "/api/transactions/00000000-0000-0000-0000-000000000000"],
    ["get", "/api/scheduled-transactions"],
    ["post", "/api/scheduled-transactions"],
    ["get", "/api/investment-boxes"],
    ["post", "/api/investment-boxes"],
    ["patch", "/api/investment-boxes/00000000-0000-0000-0000-000000000000/transfer"],
    ["get", "/api/activity-logs"],
  ];

  it.each(protectedEndpoints)("rejeita acesso não autenticado a %s %s", async (method, url) => {
    const response = await request(app)[method](url);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Autenticação obrigatória." });
  });

  it.each(["http://localhost:5173", "https://aura-finance-system.vercel.app"])("aceita a origem CORS %s", async (origin) => {
    const response = await request(app).get("/api/transactions").set("Origin", origin);

    expect(response.headers["access-control-allow-origin"]).toBe(origin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });
});
