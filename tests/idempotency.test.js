import { beforeEach, describe, expect, it } from "vitest";
import { respondIdempotently, resetIdempotencyStore } from "../backend/idempotency.js";
import { createIdempotencyKey } from "../src/lib/idempotency";

function createRequest({ key, userId = "user-1", method = "POST", path = "/api/transactions" } = {}) {
  return {
    user: { id: userId },
    method,
    path,
    baseUrl: "",
    originalUrl: path,
    get(header) {
      return header.toLowerCase() === "idempotency-key" ? key : undefined;
    },
  };
}

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe("idempotência de mutações", () => {
  beforeEach(() => resetIdempotencyStore());

  it("executa a operação uma vez para chamadas simultâneas e reproduz a resposta", async () => {
    const key = createIdempotencyKey("transaction-expense");
    const firstResponse = createResponse();
    const secondResponse = createResponse();
    let calls = 0;
    let release;
    const pending = new Promise((resolve) => { release = resolve; });
    const operation = async () => {
      calls += 1;
      await pending;
      return { status: 201, body: { id: "transaction-1" } };
    };

    const first = respondIdempotently(createRequest({ key }), firstResponse, operation);
    const second = respondIdempotently(createRequest({ key }), secondResponse, operation);
    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await Promise.all([first, second]);

    expect(calls).toBe(1);
    expect(firstResponse.statusCode).toBe(201);
    expect(secondResponse.statusCode).toBe(201);
    expect(firstResponse.body).toEqual(secondResponse.body);
  });

  it("isola a mesma chave por usuário e endpoint", async () => {
    const key = "same-key";
    let calls = 0;
    const operation = async () => ({ status: 201, body: { call: ++calls } });

    await respondIdempotently(createRequest({ key, userId: "user-1" }), createResponse(), operation);
    await respondIdempotently(createRequest({ key, userId: "user-2" }), createResponse(), operation);
    await respondIdempotently(createRequest({ key, userId: "user-1", path: "/api/investment-boxes" }), createResponse(), operation);

    expect(calls).toBe(3);
  });

  it("executa normalmente quando a requisição não informa uma chave", async () => {
    let calls = 0;
    const operation = async () => ({ status: 200, body: { call: ++calls } });

    await respondIdempotently(createRequest(), createResponse(), operation);
    await respondIdempotently(createRequest(), createResponse(), operation);

    expect(calls).toBe(2);
  });

  it("remove a chave após falha para permitir nova tentativa", async () => {
    const key = "retry-key";
    let calls = 0;
    const operation = async () => {
      calls += 1;
      if (calls === 1) throw new Error("falha temporária");
      return { status: 201, body: { recovered: true } };
    };

    await expect(respondIdempotently(createRequest({ key }), createResponse(), operation)).rejects.toThrow("falha temporária");
    const response = createResponse();
    await respondIdempotently(createRequest({ key }), response, operation);

    expect(calls).toBe(2);
    expect(response.body).toEqual({ recovered: true });
  });
});

describe("gerador de chaves idempotentes", () => {
  it("gera chaves não vazias, prefixadas e diferentes", () => {
    const first = createIdempotencyKey("transaction-income");
    const second = createIdempotencyKey("transaction-income");

    expect(first).toMatch(/^transaction-income-/);
    expect(first).not.toBe(second);
  });
});
