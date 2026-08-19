import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../backend/server.js";
import { getSupabaseAdmin } from "../backend/supabase.js";

const email = `aura.integration.${Date.now()}@example.com`;
const registrationEmail = `aura-reg-${Date.now().toString().slice(-8)}@example.com`;
const password = "TesteSupabase#2026";
let userId;
let registrationUserId;

try {
  const registration = await request(app)
    .post("/api/register")
    .send({ name: "Cadastro Aura", email: registrationEmail, password })
    .expect(201);
  assert.ok(registration.body.token, "O cadastro automático deve retornar uma sessão.");

  const { data: registeredUsers, error: registeredUsersError } = await getSupabaseAdmin().auth.admin.listUsers();
  if (registeredUsersError) throw registeredUsersError;
  const registeredUser = registeredUsers.users.find((user) => user.email === registrationEmail);
  assert.ok(registeredUser, "O cadastro deve criar o usuário no Supabase Auth.");
  assert.equal(registeredUser.email_confirmed_at !== null, true, "O usuário de teste deve ser confirmado sem e-mail.");
  registrationUserId = registeredUser.id;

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

  const { data: persistedTransaction, error: transactionQueryError } = await getSupabaseAdmin()
    .from("transactions")
    .select("user_id, amount, description")
    .eq("id", transaction.body.id)
    .single();
  if (transactionQueryError) throw transactionQueryError;
  assert.equal(persistedTransaction.user_id, userId, "A transação deve pertencer ao usuário autenticado.");
  assert.equal(Number(persistedTransaction.amount), 100, "A requisição deve gravar o valor no banco.");
  assert.equal(persistedTransaction.description, "Receita de teste");

  const updatedTransaction = await request(app)
    .patch(`/api/transactions/${transaction.body.id}`)
    .set(authorization)
    .send({
      type: "expense",
      amount: 125.5,
      description: "Despesa atualizada",
      category: "Testes editados",
      date: "2026-08-13",
    })
    .expect(200);
  assert.equal(updatedTransaction.body.id, transaction.body.id);
  assert.equal(updatedTransaction.body.type, "expense");
  assert.equal(updatedTransaction.body.amount, 125.5);
  assert.equal(updatedTransaction.body.description, "Despesa atualizada");
  assert.equal(updatedTransaction.body.category, "Testes editados");
  assert.equal(updatedTransaction.body.date, "2026-08-13");

  const { data: editedPersistedTransaction, error: editedQueryError } = await getSupabaseAdmin()
    .from("transactions")
    .select("user_id, type, amount, description, category, transaction_date")
    .eq("id", transaction.body.id)
    .single();
  if (editedQueryError) throw editedQueryError;
  assert.equal(editedPersistedTransaction.user_id, userId);
  assert.equal(editedPersistedTransaction.type, "expense");
  assert.equal(Number(editedPersistedTransaction.amount), 125.5);
  assert.equal(editedPersistedTransaction.description, "Despesa atualizada");
  assert.equal(editedPersistedTransaction.category, "Testes editados");
  assert.equal(editedPersistedTransaction.transaction_date, "2026-08-13");

  const invalidUpdate = await request(app)
    .patch(`/api/transactions/${transaction.body.id}`)
    .set(authorization)
    .send({
      type: "expense",
      amount: 0,
      description: "",
      category: "",
      date: "invalid-date",
    })
    .expect(400);
  assert.equal(invalidUpdate.body.error, "O valor deve ser maior que zero.");

  await request(app)
    .patch("/api/transactions/00000000-0000-0000-0000-000000000000")
    .set(authorization)
    .send({
      type: "income",
      amount: 10,
      description: "Registro inexistente",
      category: "Teste",
      date: "2026-08-12",
    })
    .expect(404);

  const csvExport = await request(app)
    .get("/api/statement/export/csv")
    .query({ from: "2026-08-01", to: "2026-08-14" })
    .set(authorization)
    .expect(200);
  assert.match(csvExport.headers["content-type"], /text\/csv/);
  assert.match(csvExport.text, /Despesa atualizada/);
  assert.match(csvExport.text, /125,50/);

  const ofxExport = await request(app)
    .get("/api/statement/export/ofx")
    .query({ from: "2026-08-01", to: "2026-08-14" })
    .set(authorization)
    .expect(200);
  assert.match(ofxExport.headers["content-type"], /application\/x-ofx/);
  assert.match(ofxExport.text, /<TRNTYPE>DEBIT<\/TRNTYPE>/);
  assert.match(ofxExport.text, /<TRNAMT>-125\.50<\/TRNAMT>/);

  const pdfExport = await request(app)
    .get("/api/statement/export/pdf")
    .query({ from: "2026-08-01", to: "2026-08-14" })
    .set(authorization)
    .expect(200);
  assert.match(pdfExport.headers["content-type"], /application\/pdf/);
  assert.equal(pdfExport.body.subarray(0, 5).toString(), "%PDF-");

  await request(app)
    .post("/api/transactions")
    .set(authorization)
    .send({
      type: "income",
      amount: 200,
      description: "Saldo de suporte",
      category: "Teste",
      date: "2026-08-12",
    })
    .expect(201);

  const investmentBox = await request(app)
    .post("/api/investment-boxes")
    .set(authorization)
    .send({ name: "Caixinha de teste", cdiPercent: 100 })
    .expect(201);

  const { data: persistedBox, error: boxQueryError } = await getSupabaseAdmin()
    .from("investment_boxes")
    .select("user_id, amount, last_yield_applied_at")
    .eq("id", investmentBox.body.id)
    .single();
  if (boxQueryError) throw boxQueryError;
  assert.equal(persistedBox.user_id, userId);
  assert.equal(Number(persistedBox.amount), 0);
  assert.equal(persistedBox.last_yield_applied_at, null, "O novo campo do SQL deve existir no banco.");

  const transfer = await request(app)
    .patch(`/api/investment-boxes/${investmentBox.body.id}/transfer`)
    .set(authorization)
    .send({ amount: 50 })
    .expect(200);
  assert.equal(transfer.body.amount, 50);

  const { data: persistedTransfer, error: transferQueryError } = await getSupabaseAdmin()
    .from("investment_boxes")
    .select("amount")
    .eq("id", investmentBox.body.id)
    .single();
  if (transferQueryError) throw transferQueryError;
  assert.equal(Number(persistedTransfer.amount), 50, "O aporte deve atualizar o saldo no banco.");

  const logs = await request(app)
    .get("/api/activity-logs")
    .set(authorization)
    .expect(200);
  assert.equal(logs.body.length, 2, "A criação e o aporte devem gerar eventos.");

  await request(app)
    .delete(`/api/transactions/${transaction.body.id}`)
    .set(authorization)
    .expect(204);

  const { data: removedTransaction, error: removalQueryError } = await getSupabaseAdmin()
    .from("transactions")
    .select("id")
    .eq("id", transaction.body.id)
    .maybeSingle();
  if (removalQueryError) throw removalQueryError;
  assert.equal(removedTransaction, null, "A exclusão pela API deve remover o registro do banco.");

  console.log("Integração Supabase validada com sucesso.");
} finally {
  if (userId) {
    const { error } = await getSupabaseAdmin().auth.admin.deleteUser(userId);
    if (error) throw error;
  }
  if (registrationUserId) {
    const { error } = await getSupabaseAdmin().auth.admin.deleteUser(registrationUserId);
    if (error) throw error;
  }
}
