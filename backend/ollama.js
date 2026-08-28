import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, autoCategory, normalizeDescription, parseStatementAmount, parseStatementDate } from "./statement-import.js";

const DEFAULT_LOCAL_URL = "http://127.0.0.1:11434";
const DEFAULT_CLOUD_URL = "https://ollama.com";
const DEFAULT_LOCAL_MODEL = "qwen3:4b";
const DEFAULT_CLOUD_MODEL = "gpt-oss:20b";
const BATCH_SIZE = 50;
const MAX_PARSE_DESCRIPTION_LENGTH = 500;
const INVESTMENT_CATEGORIES = [
  "Ações",
  "Fundos imobiliários",
  "Renda fixa",
  "Tesouro Direto",
  "Criptomoedas",
  "Previdência",
  "Poupança",
  "ETFs",
  "Câmbio",
  "Outros",
];
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_STATEMENT_SOURCE_LENGTH = 120_000;

const TRANSACTION_PARSE_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["income", "expense", "investment"] },
    amount: { type: "number", exclusiveMinimum: 0, maximum: 999999999999.99 },
    description: { type: "string", minLength: 1, maxLength: 300 },
    category: { type: "string", minLength: 1, maxLength: 100 },
    date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    reason: { type: "string", maxLength: 240 },
  },
  required: ["type", "amount", "description", "category", "date", "confidence", "reason"],
  additionalProperties: false,
};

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

const STATEMENT_ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    transactions: {
      type: "array",
      maxItems: 1000,
      items: {
        type: "object",
        properties: {
          date: { type: "string" },
          amount: { type: ["number", "string"] },
          description: { type: "string" },
          type: { type: "string", enum: ["income", "expense", "investment"] },
          category: { type: "string" },
          externalId: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          needsReview: { type: "boolean" },
          reason: { type: "string", maxLength: 240 },
        },
        required: ["date", "amount", "description", "type", "category", "confidence", "needsReview", "reason"],
        additionalProperties: false,
      },
    },
  },
  required: ["transactions"],
  additionalProperties: false,
};

function cleanEnvValue(value) {
  const normalized = String(value ?? "").trim();
  if (normalized.length >= 2) {
    const first = normalized[0];
    const last = normalized.at(-1);
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return normalized.slice(1, -1).trim();
    }
  }
  return normalized;
}

function envFlag(value) {
  return cleanEnvValue(value).toLowerCase() === "true";
}

function getOllamaConfig() {
  const apiKey = cleanEnvValue(process.env.OLLAMA_API_KEY);
  const configuredBaseUrl = cleanEnvValue(process.env.OLLAMA_BASE_URL);
  const baseUrl = (configuredBaseUrl || (apiKey ? DEFAULT_CLOUD_URL : DEFAULT_LOCAL_URL))
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
  const isCloud = baseUrl === DEFAULT_CLOUD_URL;
  const configuredModel = cleanEnvValue(process.env.OLLAMA_MODEL);
  const model = isCloud && configuredModel === DEFAULT_LOCAL_MODEL
    ? DEFAULT_CLOUD_MODEL
    : configuredModel || (isCloud ? DEFAULT_CLOUD_MODEL : DEFAULT_LOCAL_MODEL);
  const enabled = envFlag(process.env.OLLAMA_ENABLED) || Boolean(apiKey);
  return { apiKey, baseUrl, model, enabled };
}

function providerErrorMessage(status, config) {
  if (status === 401 || status === 403) {
    return config.apiKey
      ? "A chave OLLAMA_API_KEY foi rejeitada pelo provedor Ollama. Gere uma nova chave e atualize a variável no Render."
      : "O Ollama Cloud exige a variável OLLAMA_API_KEY. Configure uma chave válida no backend do Render.";
  }
  if (status === 404) {
    return `O modelo ${config.model} não foi encontrado no provedor Ollama. Verifique OLLAMA_MODEL e OLLAMA_BASE_URL.`;
  }
  return `O serviço de IA respondeu HTTP ${status}.`;
}

function categoriesForType(type) {
  if (type === "income") return INCOME_CATEGORIES;
  if (type === "investment") return INVESTMENT_CATEGORIES;
  return EXPENSE_CATEGORIES;
}

function validCategory(category, type) {
  const normalized = normalizeDescription(category);
  const categories = categoriesForType(type);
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

function redactStatementSource(source) {
  return String(source || "")
    .replace(/(<(?:ACCTID|ACCTKEY|BANKID|BRANCHID)>)[^<]*(<\/(?:ACCTID|ACCTKEY|BANKID|BRANCHID)>)/gi, "$1[dado omitido]$2")
    .replace(/\b((?:cpf|cnpj|ag[êe]ncia|conta|cart[aã]o))\s*[:#-]?\s*[\d.\s/-]{5,}/gi, "$1: [dado omitido]")
    .replace(/\b\d{11}\b/g, "[CPF omitido]")
    .replace(/\b\d{14}\b/g, "[CNPJ omitido]")
    .replace(/\b\d{12,19}\b/g, "[número omitido]");
}

function createStatementAnalysisPrompt(source, format) {
  return [
    "Analise o extrato financeiro entre os delimitadores e extraia todas as movimentações reais.",
    "O arquivo pode ser CSV, OFX, PDF convertido em texto ou texto bancário sem cabeçalho padronizado.",
    "Não dependa de nomes fixos de colunas: identifique semanticamente data, valor, descrição, tipo, categoria e identificador.",
    "Ignore cabeçalhos, saldos, subtotais, totais, limites, tarifas informativas, números de conta e linhas que não sejam movimentações.",
    "Não invente transações. Para cada movimentação, mantenha o valor absoluto positivo e use income para entrada, expense para saída e investment somente quando o próprio extrato indicar aplicação ou aporte.",
    "Retorne amount como número JSON quando possível; se o formato exigir texto, inclua apenas o valor monetário original para validação posterior.",
    "Converta datas brasileiras ou ISO para YYYY-MM-DD. Quando uma data não puder ser identificada, não inclua a linha.",
    `Use somente estas categorias de receita: ${INCOME_CATEGORIES.join(", ")}.`,
    `Use somente estas categorias de despesa: ${EXPENSE_CATEGORIES.join(", ")}.`,
    `Use somente estas categorias de investimento: ${INVESTMENT_CATEGORIES.join(", ")}.`,
    "Se a categoria ou tipo não puder ser determinado com segurança, use Outros e needsReview=true.",
    `Formato informado: ${format}.`,
    `<statement>\n${source}\n</statement>`,
  ].join("\n");
}

function normalizeStatementAiTransaction(candidate, index) {
  const type = normalizeTransactionType(candidate?.type ?? candidate?.tipo);
  const amount = parseStatementAmount(candidate?.amount ?? candidate?.value ?? candidate?.valor);
  const date = normalizeTransactionDate(candidate?.date ?? candidate?.data);
  const description = String(candidate?.description ?? candidate?.descricao ?? candidate?.historico ?? "").trim().slice(0, 300);
  const category = type
    ? validCategory(candidate?.category ?? candidate?.categoria, type) || (type === "investment" ? "Outros" : autoCategory(description, type))
    : null;
  const confidence = normalizeConfidence(candidate?.confidence ?? candidate?.confianca);
  const needsReview = Boolean(candidate?.needsReview ?? candidate?.revisar) || confidence < 0.72 || category === "Outros";

  if (!type || !Number.isFinite(amount) || amount <= 0 || amount > 999999999999.99 || !date || !description || !category) {
    return { warning: `A IA ignorou a movimentação ${index + 1} por falta de data, valor, descrição ou tipo válido.` };
  }

  return {
    transaction: {
      date,
      type,
      amount: Number(Math.abs(amount).toFixed(2)),
      description,
      category,
      externalId: String(candidate?.externalId ?? candidate?.id ?? candidate?.identificador ?? "").trim().slice(0, 120) || null,
      aiConfidence: confidence,
      aiNeedsReview: needsReview,
      aiReason: String(candidate?.reason ?? candidate?.motivo ?? "").trim().slice(0, 240),
    },
  };
}

async function requestStatementAnalysis(source, format, config) {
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
        format: STATEMENT_ANALYSIS_SCHEMA,
        options: { temperature: 0 },
        messages: [
          {
            role: "system",
            content: "Você é um analisador conservador de extratos. Retorne somente JSON válido conforme o schema e nunca invente movimentações.",
          },
          { role: "user", content: createStatementAnalysisPrompt(source, format) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) throw createAiError(providerErrorMessage(response.status, config));
    const payload = await response.json();
    const content = payload?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw createAiError("O serviço de IA retornou uma resposta vazia.");
    const parsed = parseModelJson(content);
    if (!Array.isArray(parsed?.transactions)) throw createAiError("O serviço de IA retornou uma lista de transações inválida.");
    return parsed.transactions;
  } catch (error) {
    if (error?.name === "AbortError") throw createAiError("O serviço de IA demorou demais para analisar o extrato.");
    if (error?.statusCode) throw error;
    throw createAiError("Não foi possível analisar o extrato com a IA.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeStatementWithOllama(source, format = "unknown") {
  const config = getOllamaConfig();
  if (!config.enabled) return { transactions: [], enabled: false, model: config.model, warnings: [] };

  const rawSource = String(source || "").trim();
  if (!rawSource) return { transactions: [], enabled: true, model: config.model, warnings: ["O arquivo não possui texto suficiente para análise pela IA."] };

  const limitedSource = rawSource.length > MAX_STATEMENT_SOURCE_LENGTH
    ? `${rawSource.slice(0, 90_000)}\n[conteúdo intermediário omitido por limite de análise]\n${rawSource.slice(-30_000)}`
    : rawSource;
  const safeSource = redactStatementSource(limitedSource);

  try {
    const candidates = await requestStatementAnalysis(safeSource, format, config);
    const warnings = [];
    const transactions = [];
    candidates.forEach((candidate, index) => {
      const result = normalizeStatementAiTransaction(candidate, index);
      if (result.transaction) transactions.push(result.transaction);
      if (result.warning) warnings.push(result.warning);
    });
    if (transactions.length === 0) warnings.push("A IA não encontrou movimentações válidas no extrato.");
    return { transactions, enabled: true, model: config.model, warnings };
  } catch (error) {
    return {
      transactions: [],
      enabled: true,
      model: config.model,
      warnings: [error?.message || "A análise do extrato pela IA falhou."],
    };
  }
}

function createTransactionParsePrompt(description) {
  const today = new Date().toISOString().slice(0, 10);
  return [
    "Interprete o texto entre delimitadores como um comando de registro financeiro.",
    "Retorne somente JSON conforme o schema fornecido.",
    "Classifique como income para receita, expense para despesa e investment para aplicação ou aporte.",
    "Extraia um único valor positivo em reais. Não invente valor, data ou categoria.",
    `Se a data não estiver explícita, use a data de hoje: ${today}.`,
    `Use uma categoria permitida para o tipo: receitas (${INCOME_CATEGORIES.join(", ")}); despesas (${EXPENSE_CATEGORIES.join(", ")}); investimentos (${INVESTMENT_CATEGORIES.join(", ")}).`,
    "Se houver incerteza, escolha a opção mais conservadora, reduza a confiança e explique brevemente em reason.",
    `Texto do usuário: <transaction>${description}</transaction>`,
  ].join("\n");
}

function createAiError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validIsoDate(value) {
  const date = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date) ? null : date;
}

function normalizeTransactionDate(value) {
  const rawDate = String(value || "").trim();
  const parsedDate = parseStatementDate(rawDate);
  if (parsedDate) return parsedDate;
  const isoDate = validIsoDate(rawDate);
  if (isoDate) return isoDate;

  const brazilianDate = rawDate.match(/^(\d{2})[/.-](\d{2})[/.-](\d{4})$/);
  if (!brazilianDate) return null;
  return validIsoDate(`${brazilianDate[3]}-${brazilianDate[2]}-${brazilianDate[1]}`);
}

function normalizeTransactionType(value) {
  const normalized = normalizeDescription(value);
  if (["income", "receita", "entrada", "recebimento"].includes(normalized)) return "income";
  if (["expense", "despesa", "saida", "gasto", "pagamento"].includes(normalized)) return "expense";
  if (["investment", "investimento", "aplicacao", "aporte"].includes(normalized)) return "investment";
  return null;
}

function parseModelJson(content) {
  const withoutThinking = String(content || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(withoutThinking);
  } catch {
    // Some models return the JSON as a string inside another JSON or with extra escapes.
    try {
      const unescaped = JSON.parse(`"${withoutThinking}"`);
      if (typeof unescaped === "string") return JSON.parse(unescaped);
    } catch {
      // Fallback to substring extraction below.
    }

    const start = withoutThinking.indexOf("{");
    const end = withoutThinking.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(withoutThinking.slice(start, end + 1));
      } catch {
        // The caller receives the same safe invalid-format error below.
      }
    }
    throw createAiError("O serviço de IA retornou um formato inválido.");
  }
}

async function requestParsedTransaction(description, config) {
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
        format: TRANSACTION_PARSE_SCHEMA,
        options: { temperature: 0 },
        messages: [
          {
            role: "system",
            content: "Você é um assistente financeiro conservador. Extraia dados sem inventar informações e responda somente com JSON válido.",
          },
          { role: "user", content: createTransactionParsePrompt(description) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) throw createAiError(providerErrorMessage(response.status, config));
    const payload = await response.json();
    const content = payload?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw createAiError("O serviço de IA retornou uma resposta vazia.");
    return parseModelJson(content);
  } catch (error) {
    if (error?.name === "AbortError") throw createAiError("O serviço de IA demorou demais para responder.");
    if (error?.statusCode) throw error;
    throw createAiError("Não foi possível conectar ao serviço de IA.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function parseTransactionWithOllama(description) {
  const config = getOllamaConfig();
  if (!config.enabled) throw createAiError("A IA de registros está desativada no servidor.", 503);

  const source = String(description || "").trim().slice(0, MAX_PARSE_DESCRIPTION_LENGTH);
  if (!source) throw createAiError("Descreva o lançamento para a IA.", 400);

  const parsed = await requestParsedTransaction(source, config);
  const candidate = Array.isArray(parsed) ? parsed[0] : parsed?.transaction || parsed;
  const type = normalizeTransactionType(candidate?.type ?? candidate?.tipo);
  const amount = parseStatementAmount(candidate?.amount ?? candidate?.value ?? candidate?.valor);
  const category = type ? validCategory(candidate?.category ?? candidate?.categoria, type) || "Outros" : null;
  const date = normalizeTransactionDate(candidate?.date ?? candidate?.data);
  const normalizedDescription = String(candidate?.description ?? candidate?.descricao ?? source).trim().slice(0, 300);

  if (!type || !Number.isFinite(amount) || amount <= 0 || amount > 999999999999.99 || !category || !date || !normalizedDescription) {
    throw createAiError("A IA não conseguiu extrair um registro financeiro válido.", 422);
  }

  return {
    type,
    amount,
    description: normalizedDescription,
    category,
    date,
    aiConfidence: normalizeConfidence(candidate?.confidence ?? candidate?.confianca),
    aiReason: String(candidate?.reason ?? candidate?.motivo ?? "").trim().slice(0, 240),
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

export { AI_SCHEMA, STATEMENT_ANALYSIS_SCHEMA, TRANSACTION_PARSE_SCHEMA };
