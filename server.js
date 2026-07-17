import "dotenv/config";
import { createServer } from "node:http";
import { Groq } from "groq-sdk";
import process from "process";

const PORT = 3001;
const groq = process.env.GROQ_API_KEY ? new Groq() : null;

const sendJson = (response, statusCode, body) => {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
};

const getJsonBody = async (request) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  return JSON.parse(body);
};

const parseTransaction = async (description) => {
  const today = new Date().toISOString().slice(0, 10);
  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    temperature: 0,
    max_completion_tokens: 300,
    top_p: 1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Extraia uma transação financeira do texto do usuário. Responda exclusivamente um JSON com type ("income" ou "expense"), amount (número positivo), description (texto curto), category (texto curto) e date (YYYY-MM-DD). Hoje é ${today}; use essa data quando ela não for informada. Não invente valores.`,
      },
      { role: "user", content: description },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("A IA não retornou uma transação.");

  const transaction = JSON.parse(content);
  if (
    !["income", "expense"].includes(transaction.type) ||
    !Number.isFinite(Number(transaction.amount)) ||
    Number(transaction.amount) <= 0 ||
    !transaction.description ||
    !transaction.category ||
    !/^\d{4}-\d{2}-\d{2}$/.test(transaction.date)
  ) {
    throw new Error("A resposta da IA não contém uma transação válida.");
  }

  return { ...transaction, amount: Number(transaction.amount) };
};

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/api/transactions/parse") {
    sendJson(response, 404, { error: "Rota não encontrada." });
    return;
  }

  if (!groq) {
    sendJson(response, 503, {
      error: "Configure GROQ_API_KEY no arquivo .env.",
    });
    return;
  }

  try {
    const { description } = await getJsonBody(request);
    if (typeof description !== "string" || !description.trim()) {
      sendJson(response, 400, {
        error: "Descreva a transação para usar a IA.",
      });
      return;
    }

    sendJson(response, 200, await parseTransaction(description.trim()));
  } catch (error) {
    sendJson(response, 500, {
      error: error.message || "Não foi possível interpretar a transação.",
    });
  }
});

server.listen(PORT, () => {
  console.log(`API de IA disponível em http://localhost:${PORT}`);
});
