import jwt from "jsonwebtoken";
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
    ["post", "/api/transactions/parse"],
    ["patch", "/api/transactions/00000000-0000-0000-0000-000000000000"],
    ["delete", "/api/transactions/00000000-0000-0000-0000-000000000000"],
    ["get", "/api/scheduled-transactions"],
    ["post", "/api/scheduled-transactions"],
    ["get", "/api/investment-boxes"],
    ["post", "/api/investment-boxes"],
    ["patch", "/api/investment-boxes/00000000-0000-0000-0000-000000000000/transfer"],
    ["get", "/api/activity-logs"],
    ["get", "/api/joint-accounts"],
    ["get", "/api/joint-accounts/search-users?q=cr"],
    ["get", "/api/joint-accounts/invitations"],
    ["get", "/api/joint-accounts/00000000-0000-0000-0000-000000000000"],
    ["get", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/members"],
    ["post", "/api/joint-accounts"],
    ["post", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/invitations"],
    ["post", "/api/joint-invitations/00000000-0000-0000-0000-000000000000/accept"],
    ["post", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/transactions"],
    ["patch", "/api/joint-accounts/00000000-0000-0000-0000-000000000000"],
    ["patch", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/transactions/00000000-0000-0000-0000-000000000000"],
    ["delete", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/members/00000000-0000-0000-0000-000000000000"],
    ["delete", "/api/joint-accounts/00000000-0000-0000-0000-000000000000/transactions/00000000-0000-0000-0000-000000000000"],
  ];

  it.each(protectedEndpoints)("rejeita acesso não autenticado a %s %s", async (method, url) => {
    const response = await request(app)[method](url);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Autenticação obrigatória." });
  });

  it("rejeita bearer token que não possui estrutura JWT", async () => {
    const response = await request(app)
      .get("/api/transactions")
      .set("Authorization", "Bearer token-invalido");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Sessão inválida ou expirada." });
  });

  it("rejeita JWT expirado antes de consultar uma sessão protegida", async () => {
    const token = jwt.sign({
      sub: "11111111-1111-4111-8111-111111111111",
      aud: "authenticated",
      role: "authenticated",
      exp: Math.floor(Date.now() / 1000) - 120,
    }, process.env.JWT_SECRET, { algorithm: "HS256" });

    const response = await request(app)
      .get("/api/transactions")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Sessão inválida ou expirada." });
  });

  it("desabilita cache nas respostas da API autenticada", async () => {
    const response = await request(app).get("/api/transactions");

    expect(response.headers["cache-control"]).toContain("no-store");
    expect(response.headers.pragma).toBe("no-cache");
  });

  it.each([
    "http://localhost:5173",
    "https://aura-finance-system.vercel.app",
    "https://aura-finance-system-git-main-cristianlira-dev.vercel.app",
  ])("aceita a origem CORS %s", async (origin) => {
    const response = await request(app).get("/api/transactions").set("Origin", origin);

    expect(response.headers["access-control-allow-origin"]).toBe(origin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });
});
