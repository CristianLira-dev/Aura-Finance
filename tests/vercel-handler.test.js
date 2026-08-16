import request from "supertest";
import { describe, expect, it } from "vitest";

process.env.NODE_ENV = "test";

const { default: vercelHandler } = await import("../api/[...path].js");

describe("handler serverless da Vercel", () => {
  it("encaminha PATCH de transação sem o prefixo /api", async () => {
    const response = await request(vercelHandler)
      .patch("/transactions/00000000-0000-0000-0000-000000000000")
      .send({
        type: "income",
        amount: 10,
        description: "Teste",
        category: "Teste",
        date: "2026-08-15",
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Autenticação obrigatória." });
  });
});
