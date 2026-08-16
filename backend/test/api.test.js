import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import app from "../server.js";
import pool from "../conexao.js";

let token;
let createdTransactionId;
let createdBoxId;

const TEST_USER = {
  name: "Test User",
  email: `testuser+${Date.now()}@example.com`,
  password: "password123",
};

describe("API integration tests", () => {
  beforeAll(async () => {
    // register
    const reg = await request(app).post("/api/register").send(TEST_USER);
    expect([200,201]).toContain(reg.status);
    token = reg.body.token;
  });

  afterAll(async () => {
    // cleanup: remove created transactions, boxes and test user
    try {
      if (createdTransactionId) await pool.query("DELETE FROM transactions WHERE id = ?", [createdTransactionId]);
      if (createdBoxId) await pool.query("DELETE FROM investment_boxes WHERE id = ?", [createdBoxId]);
      if (TEST_USER.email) await pool.query("DELETE FROM users WHERE email = ?", [TEST_USER.email]);
    } catch {
      // ignore
    }
    await pool.end();
  });

  it("rejects unauthenticated access to transactions", async () => {
    const res = await request(app).get("/api/transactions");
    expect(res.status).toBe(401);
  });

  it("creates, updates, lists and deletes a transaction", async () => {
    const tx = {
      type: "income",
      amount: "123.45",
      description: "Teste automatizado",
      category: "Salário",
      date: new Date().toISOString().split("T")[0],
    };

    const res = await request(app).post("/api/transactions").set("Authorization", `Bearer ${token}`).send(tx);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    createdTransactionId = res.body.id;

    const update = await request(app)
      .patch(`/api/transactions/${createdTransactionId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "expense",
        amount: "150.00",
        description: "Teste automatizado atualizado",
        category: "Mercado",
        date: new Date().toISOString().split("T")[0],
      });
    expect(update.status).toBe(200);
    expect(update.body).toMatchObject({
      type: "expense",
      description: "Teste automatizado atualizado",
      category: "Mercado",
      amount: 150,
    });

    const list = await request(app).get("/api/transactions").set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);

    const del = await request(app).delete(`/api/transactions/${createdTransactionId}`).set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);
  });

  it("updates a scheduled transaction", async () => {
    const scheduled = {
      type: "expense",
      amount: "99.90",
      description: "Aluguel programado",
      category: "Moradia",
      nextDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      recurrence: "monthly",
    };

    const created = await request(app)
      .post("/api/scheduled-transactions")
      .set("Authorization", `Bearer ${token}`)
      .send(scheduled);

    expect(created.status).toBe(201);
    expect(created.body).toHaveProperty("id");

    const updated = await request(app)
      .patch(`/api/scheduled-transactions/${created.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "expense",
        amount: "150.00",
        description: "Aluguel programado atualizado",
        category: "Moradia",
        nextDate: new Date(Date.now() + 172800000).toISOString().split("T")[0],
        recurrence: "monthly",
      });

    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      description: "Aluguel programado atualizado",
      category: "Moradia",
      amount: 150,
      recurrence: "monthly",
    });
  });

  it("creates an investment box and transfers to it", async () => {
    const box = { name: "Caixinha Test", cdiPercent: 110 };
    const res = await request(app).post("/api/investment-boxes").set("Authorization", `Bearer ${token}`).send(box);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    createdBoxId = res.body.id;

    const transfer = await request(app)
      .patch(`/api/investment-boxes/${createdBoxId}/transfer`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: 50 });
    expect(transfer.status).toBe(200);
    expect(transfer.body).toHaveProperty("amount");
  });
});
