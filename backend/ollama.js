import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, normalizeDescription } from "./statement-import.js";

const DEFAULT_LOCAL_URL = "http://127.0.0.1:11434";
const DEFAULT_CLOUD_URL = "https://ollama.com";
const DEFAULT_MODEL = "qwen3:4b";
const BATCH_SIZE = 50;
const REQUEST_TIMEOUT_MS = 30_000;

const AI_SCHEMA = {
  type: "object",
  properties: {
    transactions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "integer", minimum: 0 },
          type: { type: "string", enum: ["income", "expense"] },
          category: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          needsReview: { type: "boolean" },
          reason: { type: "string", maxLength: 240 },
        },
        required: ["index", "type", "category", "confidence", "needsReview", "reason"],
        additionalProperties: false,
      },
    },
  },
  required: ["transactions"],
  additionalProperties: false,
};

function envFlag(value) {
  return String(value || "").trim().toLowerCase() === "true";
}

function getOllamaConfig() {
  const apiKey = String(process.env.OLLAMA_API_KEY || "").trim();
  const baseUrl = String(process.env.OLLAMA_BASE_URL || (apiKey ? DEFAULT_CLOUD_URL : DEFAULT_LOCAL_URL))
    .trim()
    .replace(/\/$/, "");
  const model = String(process.env.OLLAMA_MODEL || DEFAULT_MODEL).trim();
  const enabled = envFlag(process.env.OLLAMA_ENABLED) || Boolean(apiKey);
  return { apiKey, baseUrl, model, enabled };
}

function validCategory(category, type) {
  const normalized = normalizeDescription(category);
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return categories.find((candidate) => normalizeDescription(candidate) === normalized) || null;
}

function normalizeConfidence(value) {
  const confidence = Number(value);
  if (!Number.isFinite(confidence)) return 0;
  return Math.min(1, Math.max(0, confidence));
}

function createPrompt(transactions, categoryHints) {
  const categories = {
    income: INCOME_CATEGORIES,
    expense: EXPENSE_CATEGORIES,
  };
  return [
    "Analise as transações financeiras abaixo e retorne apenas JSON conforme o schema fornecido.",
    "Não invente transações, datas ou valores. Não altere o índice.",
    "Use a descrição e o favorecido para sugerir tipo e categoria.",
    "Nunca inferira a categoria apenas pelo nome de uma pessoa sem evidência na descrição ou histórico.",
    "Quando houver dúvida, mantenha o tipo recebido, use a categoria adequada mais conservadora e marque needsReview como true.",
    `Categorias de receita permitidas: ${categories.income.join(", ")}.`,
    `Categorias de despesa permitidas: ${categories.expense.join(", ")}.`,
    `Histórico de categorias escolhido pelo usuário: ${JSON.stringify(categoryHints.slice(0, 200))}.`,
    `Transações: ${JSON.stringify(transactions.map((transaction, index) => ({
      index,
      date: transaction.date,
      description: transaction.description,
      amount: transaction.amount,
      type: transaction.type,
      category: transaction.category,
    })))}.`,
  ].join("\n");
}

async function requestOllama(transactions, categoryHints, config) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${config.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        stream: false,
        format: AI_SCHEMA,
        options: { temperature: 0 },
        messages: [
          {
            role: "system",
            content: "Você é um classificador financeiro conservador. Responda somente com JSON válido no schema recebido.",
          },
          { role: "user", content: createPrompt(transactions, categoryHints) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Ollama respondeu HTTP ${response.status}${detail ? `: ${detail.slice(0, 180)}` : "."}`);
    }

    const payload = await response.json();
    const content = payload?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw new Error("A Ollama retornou uma resposta vazia.");
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed.transactions)) throw new Error("A Ollama retornou um formato inválido.");
    return parsed.transactions;
  } finally {
    clearTimeout(timeout);
  }
}

function applySuggestion(transaction, suggestion) {
  if (!suggestion || suggestion.index < 0) return transaction;
  const suggestedType = suggestion.type === "income" || suggestion.type === "expense" ? suggestion.type : transaction.type;
  const suggestedCategory = validCategory(suggestion.category, suggestedType) || transaction.category;
  const confidence = normalizeConfidence(suggestion.confidence);
  const needsReview = Boolean(suggestion.needsReview) || confidence < 0.72 || suggestedCategory === "Outros";
  return {
    ...transaction,
    type: suggestedType,
    category: suggestedCategory,
    aiConfidence: confidence,
    aiNeedsReview: needsReview,
    aiReason: String(suggestion.reason || "").trim().slice(0, 240),
  };
}

export function isOllamaEnabled() {
  return getOllamaConfig().enabled;
}

export async function enrichTransactionsWithOllama(transactions, categoryHints = []) {
  const config = getOllamaConfig();
  if (!config.enabled || transactions.length === 0) {
    return { transactions, enabled: false, model: config.model, warnings: [] };
  }

  const enriched = [...transactions];
  const warnings = [];
  for (let start = 0; start < transactions.length; start += BATCH_SIZE) {
    const batch = transactions.slice(start, start + BATCH_SIZE);
    try {
      const suggestions = await requestOllama(batch, categoryHints, config);
      suggestions.forEach((suggestion) => {
        const index = Number(suggestion?.index);
        if (!Number.isInteger(index) || index < 0 || index >= batch.length) return;
        enriched[start + index] = applySuggestion(batch[index], suggestion);
      });
    } catch (error) {
      warnings.push(`A análise Ollama não foi concluída neste lote: ${error?.message || "serviço indisponível"}`);
      break;
    }
  }

  return {
    transactions: enriched,
    enabled: true,
    model: config.model,
    warnings,
  };
}

export { AI_SCHEMA };
