import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeStatementWithOllama, enrichTransactionsWithOllama, isOllamaEnabled, parseTransactionWithOllama } from "../backend/ollama.js";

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

  it.each([
    ["expense", "Transporte", "Paguei R$ 42,50 no Uber hoje", "2026-08-27", 42.5],
    ["income", "Salário", "Recebi R$ 2500 de salário em 2026-08-20", "2026-08-20", 2500],
    ["investment", "Renda fixa", "Apliquei R$ 800 em renda fixa em 2026-08-21", "2026-08-21", 800],
  ])("interpreta %s com schema seguro", async (type, category, description, date, amount) => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            type,
            amount,
            description,
            category,
            date,
            confidence: 0.95,
            reason: "Dados explícitos no texto.",
          }),
        },
      }),
    });

    const result = await parseTransactionWithOllama(description);

    expect(result).toMatchObject({ type, amount, category, date, aiConfidence: 0.95 });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:11434/api/chat",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("aceita JSON cercado por thinking/markdown e campos em português", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: '<think>Vou conferir o lançamento.</think>\n```json\n{"tipo":"despesa","valor":"R$ 42,50","descricao":"Uber","categoria":"Transporte","data":"27/08/2026","confianca":"0,95","motivo":"A descrição indica transporte."}\n```',
        },
      }),
    });

    const result = await parseTransactionWithOllama("Paguei R$ 42,50 no Uber hoje");

    expect(result).toMatchObject({
      type: "expense",
      amount: 42.5,
      description: "Uber",
      category: "Transporte",
      date: "2026-08-27",
    });
  });

  it("rejeita resposta com data inválida ou categoria fora da lista", async () => {
    process.env.OLLAMA_ENABLED = "true";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            type: "investment",
            amount: 100,
            description: "Aplicação",
            category: "Categoria inventada",
            date: "2026-02-30",
            confidence: 0.4,
            reason: "incerto",
          }),
        },
      }),
    });

    await expect(parseTransactionWithOllama("Apliquei cem reais")).rejects.toMatchObject({ statusCode: 422 });
  });

  it("informa quando a IA não está configurada", async () => {
    delete process.env.OLLAMA_ENABLED;
    delete process.env.OLLAMA_API_KEY;

    await expect(parseTransactionWithOllama("Paguei R$ 20 no café")).rejects.toMatchObject({ statusCode: 503 });
  });

  it("normaliza aspas e o sufixo /api nas variáveis de ambiente", async () => {
    process.env.OLLAMA_ENABLED = '"true"';
    process.env.OLLAMA_API_KEY = '"test-key"';
    process.env.OLLAMA_BASE_URL = '"https://ollama.com/api/"';
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            type: "expense",
            amount: 20,
            description: "Café",
            category: "Alimentação",
            date: "2026-08-27",
            confidence: 0.9,
            reason: "Descrição explícita.",
          }),
        },
      }),
    });

    await parseTransactionWithOllama("Paguei R$ 20 no café");

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://ollama.com/api/chat",
      expect.objectContaining({
        headers: expect.objectContaining({ authorization: "Bearer test-key" }),
      }),
    );
  });

  it("explica quando o provedor rejeita a chave com HTTP 401", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_API_KEY = "stale-key";
    process.env.OLLAMA_BASE_URL = "https://ollama.com";
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });

    await expect(parseTransactionWithOllama("Paguei R$ 20 no café")).rejects.toThrow(
      "A chave OLLAMA_API_KEY foi rejeitada pelo provedor Ollama",
    );
  });

  it("usa um modelo cloud válido quando OLLAMA_MODEL não é informado", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_API_KEY = "test-key";
    process.env.OLLAMA_BASE_URL = "https://ollama.com";
    delete process.env.OLLAMA_MODEL;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            type: "income",
            amount: 2500,
            description: "Salário",
            category: "Salário",
            date: "2026-08-27",
            confidence: 0.95,
            reason: "Receita explícita.",
          }),
        },
      }),
    });

    await parseTransactionWithOllama("Recebi R$ 2.500 de salário");

    const request = globalThis.fetch.mock.calls[0][1];
    expect(JSON.parse(request.body).model).toBe("gpt-oss:20b");
  });

  it("substitui o modelo local legado quando a URL é cloud", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_API_KEY = "test-key";
    process.env.OLLAMA_BASE_URL = "https://ollama.com";
    process.env.OLLAMA_MODEL = "qwen3:4b";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            type: "expense",
            amount: 42.5,
            description: "Uber",
            category: "Transporte",
            date: "2026-08-27",
            confidence: 0.9,
            reason: "Despesa explícita.",
          }),
        },
      }),
    });

    await parseTransactionWithOllama("Paguei R$ 42,50 no Uber");

    const request = globalThis.fetch.mock.calls[0][1];
    expect(JSON.parse(request.body).model).toBe("gpt-oss:20b");
  });
});

describe("Ollama statement analysis", () => {
  it("extrai transações de colunas não padronizadas e normaliza os dados", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content: JSON.stringify({
            transactions: [
              {
                date: "15/08/2026",
                amount: 1234.56,
                description: "PIX recebido de cliente",
                type: "income",
                category: "Vendas",
                confidence: 0.91,
                needsReview: false,
                reason: "Entrada identificada pelo texto.",
              },
              {
                date: "2026-08-16",
                amount: 42.5,
                description: "Compra no estabelecimento",
                type: "expense",
                category: "Outros",
                confidence: 0.68,
                needsReview: true,
                reason: "Categoria sem evidência suficiente.",
              },
            ],
          }),
        },
      }),
    });

    const result = await analyzeStatementWithOllama(
      "Quando;Histórico bancário;Montante\\n15/08/2026;PIX recebido de cliente;1234,56\\n16/08/2026;Compra no estabelecimento;-42,50",
      "csv",
    );

    expect(result.transactions).toHaveLength(2);
    expect(result.transactions[0]).toMatchObject({ date: "2026-08-15", amount: 1234.56, type: "income", category: "Vendas" });
    expect(result.transactions[1]).toMatchObject({ date: "2026-08-16", amount: 42.5, type: "expense", aiNeedsReview: true });
    expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body).messages[1].content).toContain("Histórico bancário");
  });

  it("mascara identificadores bancários antes de enviar o extrato ao provedor", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: JSON.stringify({ transactions: [] }) } }),
    });

    const result = await analyzeStatementWithOllama("Conta: 12345678\\nCPF: 12345678901\\nData;Valor\\n15/08/2026;-20", "csv");
    const prompt = JSON.parse(globalThis.fetch.mock.calls[0][1].body).messages[1].content;

    expect(result.transactions).toEqual([]);
    expect(prompt).not.toContain("12345678");
    expect(prompt).not.toContain("12345678901");
    expect(prompt).toContain("dado omitido");
  });

  it("retorna warning e não quebra a prévia quando o provedor falha", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434";
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("offline"));

    const result = await analyzeStatementWithOllama("Data incomum;Histórico;Montante\\n15/08/2026;Compra;10", "csv");

    expect(result.transactions).toEqual([]);
    expect(result.warnings[0]).toContain("Não foi possível analisar o extrato com a IA");
  });
});
