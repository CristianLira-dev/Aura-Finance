import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../backend/server.js";
import { getSupabaseAdmin } from "../backend/supabase.js";

const email = `aura.integration.${Date.now()}@example.com`;
const password = "TesteSupabase#2026";
let userId;

try {
  const { data: created, error: createError } = await getSupabaseAdmin().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: "Integração Aura" },
  });
  if (createError) throw createError;
  userId = created.user.id;

  const login = await request(app)
    .post("/api/login")
    .send({ email, password })
    .expect(200);
  assert.ok(login.body.token, "O login deve devolver um token Supabase.");

  const authorization = { Authorization: `Bearer ${login.body.token}` };
  const transaction = await request(app)
    .post("/api/transactions")
    .set(authorization)
    .send({
      type: "income",
      amount: 100,
      description: "Receita de teste",
      category: "Teste",
      date: "2026-08-14",
    })
    .expect(201);
  assert.equal(transaction.body.amount, 100);

  const investmentBox = await request(app)
    .post("/api/investment-boxes")
    .set(authorization)
    .send({ name: "Caixinha de teste", cdiPercent: 100 })
    .expect(201);

  const transfer = await request(app)
    .patch(`/api/investment-boxes/${investmentBox.body.id}/transfer`)
    .set(authorization)
    .send({ amount: 50 })
    .expect(200);
  assert.equal(transfer.body.amount, 50);

  const logs = await request(app)
    .get("/api/activity-logs")
    .set(authorization)
    .expect(200);
  assert.equal(logs.body.length, 2, "A criação e o aporte devem gerar eventos.");

  await request(app)
    .delete(`/api/transactions/${transaction.body.id}`)
    .set(authorization)
    .expect(204);

  console.log("Integração Supabase validada com sucesso.");
} finally {
  if (userId) {
    const { error } = await getSupabaseAdmin().auth.admin.deleteUser(userId);
    if (error) throw error;
  }
}
