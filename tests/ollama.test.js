import { afterEach, describe, expect, it, vi } from "vitest";
import { enrichTransactionsWithOllama, isOllamaEnabled } from "../backend/ollama.js";

const originalEnvironment = { ...process.env };
const originalFetch = globalThis.fetch;

function transaction() {
  return {
    date: "2026-08-14",
    type: "expense",
    amount: 42.5,
    description: "Uber viagem",
    category: "Outros",
  };
}

afterEach(() => {
  process.env = { ...originalEnvironment };
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("Ollama transaction enrichment", () => {
  it("is disabled by default without environment configuration", () => {
    delete process.env.OLLAMA_ENABLED;
    delete process.env.OLLAMA_API_KEY;
    expect(isOllamaEnabled()).toBe(false);
  });

  it("applies structured category suggestions", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    process.env.OLLAMA_MODEL = "qwen3:4b";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            transactions: [{
              index: 0,
              type: "expense",
              category: "Transporte",
              confidence: 0.94,
              needsReview: false,
              reason: "Descrição contém Uber.",
            }],
          }),
        },
      }),
    });

    const result = await enrichTransactionsWithOllama([transaction()]);

    expect(result.enabled).toBe(true);
    expect(result.transactions[0]).toMatchObject({
      category: "Transporte",
      aiConfidence: 0.94,
      aiNeedsReview: false,
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("keeps deterministic data when Ollama fails", async () => {
    process.env.OLLAMA_ENABLED = "true";
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("offline"));

    const result = await enrichTransactionsWithOllama([transaction()]);

    expect(result.transactions[0].category).toBe("Outros");
    expect(result.warnings[0]).toContain("offline");
  });
});
