import { PDFParse } from "pdf-parse";

const EXPENSE_CATEGORIES = [
  "Alimentação",
  "Transporte",
  "Moradia",
  "Saúde",
  "Educação",
  "Lazer",
  "Compras",
  "Contas",
  "Assinaturas",
  "Outros",
];

const INCOME_CATEGORIES = [
  "Salário",
  "Freelance",
  "Investimentos",
  "Vendas",
  "Comissões",
  "Benefícios",
  "Rendimentos",
  "Reembolsos",
  "Bônus",
  "Outros",
];

const PORTUGUESE_MONTHS = {
  jan: 1,
  janeiro: 1,
  fev: 2,
  fevereiro: 2,
  mar: 3,
  marco: 3,
  março: 3,
  abr: 4,
  abril: 4,
  mai: 5,
  maio: 5,
  jun: 6,
  junho: 6,
  jul: 7,
  julho: 7,
  ago: 8,
  agosto: 8,
  set: 9,
  setembro: 9,
  out: 10,
  outubro: 10,
  nov: 11,
  novembro: 11,
  dez: 12,
  dezembro: 12,
};

const EXPENSE_CATEGORY_RULES = [
  ["Alimentação", ["supermercado", "mercado", "padaria", "restaurante", "lanchonete", "snack", "ifood", "comida", "alimento", "cafe", "café", "delivery"]],
  ["Transporte", ["uber", "99", "taxi", "táxi", "combustivel", "combustível", "gasolina", "posto", "estacionamento", "metro", "metrô", "onibus", "ônibus", "transporte"]],
  ["Moradia", ["aluguel", "condominio", "condomínio", "imobiliaria", "imobiliária", "habitação", "habitacao"]],
  ["Saúde", ["farmacia", "farmácia", "hospital", "clinica", "clínica", "consulta", "medico", "médico", "dentista", "plano de saude", "plano de saúde"]],
  ["Educação", ["escola", "curso", "faculdade", "universidade", "mensalidade escolar", "livro", "educacao", "educação"]],
  ["Lazer", ["cinema", "viagem", "hotel", "bar", "show", "ingresso", "jogo", "steam", "lazer"]],
  ["Compras", ["amazon", "shopee", "mercado livre", "magazine", "shopping", "loja", "compra"]],
  ["Contas", ["energia", "eletrica", "elétrica", "enel", "celesc", "agua", "água", "luz", "internet", "telefone", "boleto", "fatura"]],
  ["Assinaturas", ["netflix", "spotify", "disney", "prime video", "amazon prime", "youtube premium", "deezer", "globoplay", "assinatura"]],
];

const INCOME_CATEGORY_RULES = [
  ["Salário", ["salario", "salário", "folha de pagamento", "pagamento salario", "pagamento salário"]],
  ["Freelance", ["freelance", "freela", "prestacao de servico", "prestação de serviço"]],
  ["Investimentos", ["investimento", "resgate", "aplicacao", "aplicação", "fundo", "cdb", "rendimento de investimento"]],
  ["Vendas", ["venda", "vendas", "mercado pago", "mercadopago", "pagseguro"]],
  ["Comissões", ["comissao", "comissão", "comissoes", "comissões"]],
  ["Benefícios", ["beneficio", "benefício", "vale alimentacao", "vale alimentação", "auxilio", "auxílio"]],
  ["Rendimentos", ["rendimento", "juros", "dividendo", "dividendos"]],
  ["Reembolsos", ["reembolso", "reembolsos", "estorno", "devolucao", "devolução"]],
  ["Bônus", ["bonus", "bônus", "premio", "prêmio"]],
];

const CATEGORY_NAMES = new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((category) => normalizeDescription(category)));

function createImportError(message, code = "INVALID_STATEMENT") {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function normalizeDescription(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeHeader(value) {
  return normalizeDescription(value)
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function containsKeyword(description, keyword) {
  const normalizedDescription = normalizeDescription(description);
  const normalizedKeyword = normalizeDescription(keyword);
  if (!normalizedKeyword) return false;
  if (/^\d+$/.test(normalizedKeyword)) {
    return new RegExp(`(^|\\D)${normalizedKeyword}(?=\\D|$)`).test(normalizedDescription);
  }
  return normalizedDescription.includes(normalizedKeyword);
}

export function autoCategory(description, type = "expense") {
  const rules = type === "income" ? INCOME_CATEGORY_RULES : EXPENSE_CATEGORY_RULES;
  for (const [category, keywords] of rules) {
    if (keywords.some((keyword) => containsKeyword(description, keyword))) return category;
  }
  return "Outros";
}

function makeUtcDate(year, month, day) {
  const numericYear = Number(year);
  const numericMonth = Number(month);
  const numericDay = Number(day);
  if (!Number.isInteger(numericYear) || !Number.isInteger(numericMonth) || !Number.isInteger(numericDay)) return null;
  const date = new Date(Date.UTC(numericYear, numericMonth - 1, numericDay));
  if (
    date.getUTCFullYear() !== numericYear
    || date.getUTCMonth() !== numericMonth - 1
    || date.getUTCDate() !== numericDay
  ) return null;
  return `${String(numericYear).padStart(4, "0")}-${String(numericMonth).padStart(2, "0")}-${String(numericDay).padStart(2, "0")}`;
}

export function parseStatementDate(value) {
  const raw = String(value ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (!raw) return null;

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return makeUtcDate(isoMatch[1], isoMatch[2], isoMatch[3]);

  const compactMatch = raw.match(/^(\d{4})(\d{2})(\d{2})/);
  if (compactMatch) return makeUtcDate(compactMatch[1], compactMatch[2], compactMatch[3]);

  const brMatch = raw.match(/^(\d{1,2})[\\/.-](\d{1,2})[\\/.-](\d{2,4})/);
  if (brMatch) {
    const year = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return makeUtcDate(year, brMatch[2], brMatch[1]);
  }

  const monthMatch = raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/^(\d{1,2})\s+(?:de\s+)?([a-z]+)\s+(?:de\s+)?(\d{4})/);
  if (monthMatch) {
    const month = PORTUGUESE_MONTHS[monthMatch[2]];
    return month ? makeUtcDate(monthMatch[3], month, monthMatch[1]) : null;
  }

  return null;
}

export function parseStatementAmount(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  let raw = String(value ?? "").trim();
  if (!raw) return null;

  const isNegative = /^-/.test(raw) || /^\(.*\)$/.test(raw);
  raw = raw.replace(/[()]/g, "").replace(/[^\d,.-]/g, "");
  if (!raw || raw === "-" || raw === "." || raw === ",") return null;

  const lastComma = raw.lastIndexOf(",");
  const lastDot = raw.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    if (lastComma > lastDot) {
      raw = raw.replace(/\./g, "").replace(",", ".");
    } else {
      raw = raw.replace(/,/g, "");
    }
  } else if (lastComma >= 0) {
    const decimalDigits = raw.length - lastComma - 1;
    raw = decimalDigits <= 2 ? raw.replace(",", ".") : raw.replace(/,/g, "");
  } else if ((raw.match(/\./g) || []).length > 1) {
    raw = raw.replace(/\./g, "");
  } else if (lastDot >= 0 && raw.length - lastDot - 1 > 2) {
    raw = raw.replace(/\./g, "");
  }

  const amount = Number(raw);
  if (!Number.isFinite(amount)) return null;
  return isNegative ? -Math.abs(amount) : amount;
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueDescription(parts) {
  const values = parts.map(cleanText).filter(Boolean);
  const seen = new Set();
  return values.filter((value) => {
    const key = normalizeDescription(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join(" — ");
}

function normalizeType(value, signedAmount) {
  const normalized = normalizeDescription(value);
  if (normalized) {
    if (["income", "receita", "credit", "credito", "entrada", "deposit", "dep"].some((item) => normalized.includes(item))) return "income";
    if (["expense", "despesa", "debit", "debito", "saida", "saída", "pagamento", "payment"].some((item) => normalized.includes(item))) return "expense";
  }
  return signedAmount >= 0 ? "income" : "expense";
}

function normalizeParsedTransaction({ date, amount, description, category, type, externalId, rowNumber }) {
  const parsedDate = parseStatementDate(date);
  const signedAmount = parseStatementAmount(amount);
  const cleanDescription = cleanText(description);
  const normalizedType = normalizeType(type, signedAmount ?? 0);
  const warnings = [];

  if (!parsedDate) warnings.push(`Linha ${rowNumber}: data inválida.`);
  if (signedAmount === null || signedAmount === 0) warnings.push(`Linha ${rowNumber}: valor inválido ou igual a zero.`);
  if (!cleanDescription) warnings.push(`Linha ${rowNumber}: descrição ausente.`);
  if (warnings.length > 0) return { warnings };

  const normalizedCategory = cleanText(category).slice(0, 100) || autoCategory(cleanDescription, normalizedType);
  const normalizedDescription = cleanDescription.slice(0, 300);
  const positiveAmount = Math.abs(signedAmount);

  return {
    transaction: {
      date: parsedDate,
      type: normalizedType,
      amount: Number(positiveAmount.toFixed(2)),
      description: normalizedDescription,
      category: normalizedCategory,
      externalId: cleanText(externalId).slice(0, 120) || null,
    },
  };
}

function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = String(text ?? "").replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];
    if (character === '"') {
      if (quoted && next === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell.trim());
    if (row.some((value) => value !== "")) rows.push(row);
  }
  if (quoted) throw createImportError("O CSV possui aspas não fechadas.");
  return rows;
}

function inferCsvDelimiter(text) {
  const firstLines = String(text ?? "").split(/\r?\n/).filter((line) => line.trim()).slice(0, 4).join("\n");
  const candidates = [";", ",", "\t"];
  return candidates.sort((first, second) => {
    const firstCount = firstLines.split(first).length - 1;
    const secondCount = firstLines.split(second).length - 1;
    return secondCount - firstCount;
  })[0];
}

function findColumn(headers, patterns) {
  return headers.findIndex((header) => patterns.some((pattern) => header === pattern || header.includes(pattern)));
}

function buildCsvColumnMap(headers, columnCount) {
  const normalizedHeaders = headers.map(normalizeHeader);
  const date = findColumn(normalizedHeaders, ["data", "date", "posted", "lancamento", "lançamento"]);
  const movement = findColumn(normalizedHeaders, ["movimentacao", "movimentação", "movement", "saldo"]);
  const amount = findColumn(normalizedHeaders, ["valor", "amount", "value", "quantia"]);
  const description = findColumn(normalizedHeaders, ["descricao", "descrição", "description", "historico", "histórico", "memo", "estabelecimento", "favorecido", "nome"]);
  const category = findColumn(normalizedHeaders, ["categoria", "category", "classificacao", "classificação"]);
  const type = findColumn(normalizedHeaders, ["tipo", "type", "natureza"]);
  const externalId = findColumn(normalizedHeaders, ["identificador", "id", "fitid", "documento", "referencia", "referência"]);

  return {
    date: date >= 0 ? date : 0,
    amount: movement >= 0 ? movement : amount >= 0 ? amount : 1,
    description: description >= 0 ? description : columnCount > 3 ? 3 : 2,
    category: category >= 0 ? category : -1,
    type: type >= 0 ? type : -1,
    externalId: externalId >= 0 ? externalId : -1,
  };
}

export function parseStatementCsv(text) {
  if (!String(text ?? "").trim()) throw createImportError("O arquivo CSV está vazio.", "EMPTY_STATEMENT");
  const delimiter = inferCsvDelimiter(text);
  const rows = parseCsvRows(text, delimiter);
  if (rows.length === 0) throw createImportError("Nenhuma linha foi encontrada no arquivo CSV.", "EMPTY_STATEMENT");

  const firstRowHeaders = rows[0].map(normalizeHeader);
  const looksLikeHeader = findColumn(firstRowHeaders, ["data", "date"]) >= 0
    && findColumn(firstRowHeaders, ["valor", "amount", "value", "movimentacao", "movimentação"]) >= 0;
  const columnMap = buildCsvColumnMap(looksLikeHeader ? rows[0] : [], rows[0].length);
  const dataRows = looksLikeHeader ? rows.slice(1) : rows;
  const transactions = [];
  const warnings = [];

  dataRows.forEach((row, rowIndex) => {
    const rowNumber = looksLikeHeader ? rowIndex + 2 : rowIndex + 1;
    const firstCell = normalizeHeader(row[0]);
    if (!row.some((value) => String(value).trim())) return;
    if (["resumo", "total de entradas", "total de saidas", "total de saídas", "resultado do periodo", "resultado do período"].includes(firstCell)) return;

    const result = normalizeParsedTransaction({
      date: row[columnMap.date],
      amount: row[columnMap.amount],
      description: row[columnMap.description],
      category: columnMap.category >= 0 ? row[columnMap.category] : "",
      type: columnMap.type >= 0 ? row[columnMap.type] : "",
      externalId: columnMap.externalId >= 0 ? row[columnMap.externalId] : "",
      rowNumber,
    });
    if (result.transaction) transactions.push(result.transaction);
    else warnings.push(...result.warnings);
  });

  if (transactions.length === 0) throw createImportError("Nenhuma transação válida foi encontrada no CSV.", "EMPTY_STATEMENT");
  return { transactions, warnings, delimiter };
}

function decodeXmlEntities(value) {
  return String(value ?? "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function getOfxTag(block, tag) {
  const expression = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)(?=<\\/?[A-Za-z][^>]*>|$)`, "i");
  const match = block.match(expression);
  if (!match) return "";
  return cleanText(decodeXmlEntities(match[1]));
}

function extractOfxTransactions(text) {
  const blocks = [];
  const expression = /<STMTTRN\b[^>]*>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN\b|<\/BANKTRANLIST>))/gi;
  let match;
  while ((match = expression.exec(String(text ?? ""))) !== null) blocks.push(match[1]);
  return blocks;
}

export function parseStatementOfx(text) {
  if (!String(text ?? "").trim()) throw createImportError("O arquivo OFX está vazio.", "EMPTY_STATEMENT");
  const blocks = extractOfxTransactions(text);
  if (blocks.length === 0) throw createImportError("Nenhuma transação OFX foi encontrada no arquivo.", "EMPTY_STATEMENT");

  const transactions = [];
  const warnings = [];
  blocks.forEach((block, index) => {
    const amount = getOfxTag(block, "TRNAMT");
    const transactionType = getOfxTag(block, "TRNTYPE");
    const name = getOfxTag(block, "NAME");
    const memo = getOfxTag(block, "MEMO");
    const description = CATEGORY_NAMES.has(normalizeDescription(memo)) ? name : uniqueDescription([name, memo]);
    const result = normalizeParsedTransaction({
      date: getOfxTag(block, "DTPOSTED"),
      amount,
      description,
      category: CATEGORY_NAMES.has(normalizeDescription(memo)) ? memo : "",
      type: transactionType,
      externalId: getOfxTag(block, "FITID") || getOfxTag(block, "REFNUM") || getOfxTag(block, "CHECKNUM"),
      rowNumber: index + 1,
    });
    if (result.transaction) transactions.push(result.transaction);
    else warnings.push(...result.warnings);
  });

  if (transactions.length === 0) throw createImportError("Nenhuma transação válida foi encontrada no OFX.", "EMPTY_STATEMENT");
  return { transactions, warnings };
}

const PDF_MOVEMENT_RULES = [
  { type: "income", pattern: /^(transfer[eê]ncia recebida pelo pix|transfer[eê]ncia recebida|pix recebido|dep[oó]sito|cr[eé]dito)\b/i },
  { type: "expense", pattern: /^(transfer[eê]ncia enviada pelo pix|transfer[eê]ncia enviada|pix enviado|compra no d[eé]bito|pagamento de boleto efetuado|pagamento|saque|d[eé]bito|tarifa)\b/i },
];

const PDF_MONEY_SUFFIX = /([+-]?\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*(?:,\d{2})|[+-]?\s*(?:R\$\s*)?\d+(?:,\d{2})?)\s*$/;
const PDF_DAY_HEADER = /^\s*(\d{1,2})\s+([A-Za-zÀ-ÿ]+)\s+(\d{4})\b/;

function parsePdfAmountSuffix(line) {
  const match = String(line ?? "").match(PDF_MONEY_SUFFIX);
  if (!match) return null;
  const amount = parseStatementAmount(match[1]);
  if (amount === null) return null;
  return {
    amount,
    text: String(line).slice(0, match.index).trim(),
  };
}

function getPdfMovement(line) {
  const source = String(line ?? "").trim();
  const rule = PDF_MOVEMENT_RULES.find(({ pattern }) => pattern.test(source));
  if (!rule) return null;
  return {
    type: rule.type,
    pattern: rule.pattern,
    description: source.replace(rule.pattern, "").trim(),
  };
}

function isPdfNoise(line) {
  const normalized = normalizeDescription(line);
  if (!normalized) return true;
  if (/^--?\s*\d+\s+of\s+\d+\s*--?$/.test(normalized)) return true;
  return [
    "saldo do dia",
    "total de entradas",
    "total de saidas",
    "resultado do periodo",
    "saldo inicial",
    "saldo final do periodo",
    "rendimento liquido",
    "valores em r",
    "extrato gerado",
    "tem alguma duvida",
    "caso a solucao fornecida",
    "nao nos responsabilizamos",
    "asseguramos a autenticidade",
    "nu financeira",
    "nu pagamentos",
  ].some((prefix) => normalized.startsWith(prefix));
}

function isPdfAccountDetail(line) {
  const normalized = normalizeDescription(line);
  const compact = normalized.replace(/\s+/g, "");
  const standaloneAccountNumber = /^\d{4,}-\d$/.test(compact);
  return standaloneAccountNumber
    || normalized.startsWith("pagamentos - ip")
    || normalized.startsWith("agencia")
    || normalized.startsWith("conta")
    || normalized.startsWith("cnpj")
    || /\bagencia\s*:|\bconta\s*:/.test(normalized);
}

function cleanPdfDescription(parts) {
  return uniqueDescription(parts.filter((part) => !isPdfAccountDetail(part))).slice(0, 300);
}

function parsePdfDay(line) {
  const match = String(line ?? "").match(PDF_DAY_HEADER);
  if (!match) return null;
  return parseStatementDate(`${match[1]} ${match[2]} ${match[3]}`);
}

function addPdfPendingTransaction(pending, amount, rowNumber, transactions, warnings) {
  if (!pending) return;
  if (amount === null || amount === undefined) {
    warnings.push(`Linha ${pending.rowNumber}: não foi possível localizar o valor da movimentação.`);
    return;
  }

  const result = normalizeParsedTransaction({
    date: pending.date,
    amount,
    description: cleanPdfDescription(pending.parts),
    type: pending.type,
    rowNumber: pending.rowNumber || rowNumber,
  });
  if (result.transaction) transactions.push(result.transaction);
  else warnings.push(...result.warnings);
}

export function parseStatementPdfText(text) {
  if (!String(text ?? "").trim()) throw createImportError("O PDF está vazio ou não possui texto extraível.", "EMPTY_STATEMENT");

  const transactions = [];
  const warnings = [];
  const lines = String(text).replace(/\r/g, "").split("\n");
  let currentDate = null;
  let pending = null;

  lines.forEach((rawLine, index) => {
    const line = cleanText(rawLine);
    const rowNumber = index + 1;
    const day = parsePdfDay(line);
    if (day) {
      currentDate = day;
      if (pending) {
        addPdfPendingTransaction(pending, null, rowNumber, transactions, warnings);
        pending = null;
      }
      const dayPrefix = line.match(PDF_DAY_HEADER)?.[0] || line;
      const remainingDayLine = line.slice(dayPrefix.length).trim();
      if (!remainingDayLine || isPdfNoise(remainingDayLine)) return;
    }

    if (!currentDate || isPdfNoise(line)) return;

    if (isPdfAccountDetail(line)) return;

    const movement = getPdfMovement(line);
    const amountInfo = parsePdfAmountSuffix(line);
    const textWithoutAmount = amountInfo ? amountInfo.text : line;

    if (movement) {
      if (pending) addPdfPendingTransaction(pending, null, rowNumber, transactions, warnings);
      pending = {
        date: currentDate,
        type: movement.type,
        parts: [textWithoutAmount.replace(movement.pattern, "").trim()],
        rowNumber,
      };
      if (amountInfo) {
        addPdfPendingTransaction(pending, amountInfo.amount, rowNumber, transactions, warnings);
        pending = null;
      }
      return;
    }

    if (!pending) return;
    if (amountInfo) {
      if (textWithoutAmount) pending.parts.push(textWithoutAmount);
      addPdfPendingTransaction(pending, amountInfo.amount, rowNumber, transactions, warnings);
      pending = null;
      return;
    }

    pending.parts.push(line);
  });

  if (pending) addPdfPendingTransaction(pending, null, lines.length, transactions, warnings);
  if (transactions.length === 0) throw createImportError("Nenhuma transação válida foi encontrada no PDF. Verifique se o arquivo possui texto selecionável.", "EMPTY_STATEMENT");
  return { transactions, warnings };
}

export async function parseStatementPdf(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input || "");
  if (buffer.length === 0) throw createImportError("O arquivo PDF está vazio.", "EMPTY_STATEMENT");

  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    try {
      return { ...parseStatementPdfText(result.text), rawText: result.text };
    } catch (error) {
      if (error?.code === "EMPTY_STATEMENT" && String(result.text || "").trim()) {
        return { transactions: [], warnings: [error.message], rawText: result.text };
      }
      throw error;
    }
  } catch (error) {
    if (error?.code === "EMPTY_STATEMENT") throw error;
    throw createImportError("Não foi possível ler o PDF. Use um extrato com texto selecionável e tente novamente.", "INVALID_PDF");
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

export function parseStatement(content, format) {
  const normalizedFormat = String(format || "").trim().toLowerCase();
  if (normalizedFormat === "csv") return parseStatementCsv(content);
  if (["ofx", "qfx", "xml"].includes(normalizedFormat)) return parseStatementOfx(content);
  throw createImportError("Formato de extrato não suportado. Use CSV ou OFX.", "UNSUPPORTED_FORMAT");
}

export { EXPENSE_CATEGORIES, INCOME_CATEGORIES };
