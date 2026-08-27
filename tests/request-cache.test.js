import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { clearRequestCache, fetchWithCache, getCacheTtl, resetRequestCache } from "../src/lib/requestCache";

describe("cache de requisições", () => {
  beforeEach(() => resetRequestCache());
  afterEach(() => resetRequestCache());

  it("define TTL para dados frequentes e desabilita cache para operações sensíveis", () => {
    expect(getCacheTtl("/api/transactions")).toBeGreaterThan(0);
    expect(getCacheTtl("/api/joint-accounts/abc")).toBeGreaterThan(0);
    expect(getCacheTtl("/api/auth/verification-status")).toBe(0);
    expect(getCacheTtl("/api/statement/export/pdf")).toBe(0);
  });

  it("reutiliza uma resposta bem-sucedida dentro do TTL", async () => {
    const response = () => new Response(JSON.stringify({ value: 42 }), { status: 200, headers: { "Content-Type": "application/json" } });
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return response();
    };

    const first = await fetchWithCache("/api/transactions", fetcher);
    const second = await fetchWithCache("/api/transactions", fetcher);

    expect(calls).toBe(1);
    expect(await first.json()).toEqual({ value: 42 });
    expect(await second.json()).toEqual({ value: 42 });
  });

  it("deduplica chamadas simultâneas para a mesma chave", async () => {
    let calls = 0;
    let resolveRequest;
    const request = new Promise((resolve) => { resolveRequest = resolve; });
    const fetcher = () => {
      calls += 1;
      return request;
    };

    const first = fetchWithCache("/api/activity-logs", fetcher);
    const second = fetchWithCache("/api/activity-logs", fetcher);
    resolveRequest(new Response(JSON.stringify([{ id: 1 }]), { status: 200 }));

    const [firstResponse, secondResponse] = await Promise.all([first, second]);
    expect(calls).toBe(1);
    expect(await firstResponse.json()).toEqual([{ id: 1 }]);
    expect(await secondResponse.json()).toEqual([{ id: 1 }]);
  });

  it("limpa o cache por prefixo e força uma nova chamada", async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return new Response(JSON.stringify({ calls }), { status: 200 });
    };

    await fetchWithCache("/api/investment-boxes", fetcher);
    clearRequestCache("/api/investment-boxes");
    const refreshed = await fetchWithCache("/api/investment-boxes", fetcher);

    expect(calls).toBe(2);
    expect(await refreshed.json()).toEqual({ calls: 2 });
  });
});
