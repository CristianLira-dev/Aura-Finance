const ERROR_MESSAGES = [
  [/unregistered api key/i, "A chave da API não está registrada."],
  [/invalid api key/i, "A chave da API é inválida."],
  [/invalid token/i, "A sessão é inválida. Entre novamente."],
  [/token.*expired|expired token/i, "Sua sessão expirou. Entre novamente."],
  [/authentication required|authenticação obrigatória/i, "Autenticação obrigatória."],
  [/unauthorized/i, "Você não tem autorização para realizar esta ação."],
  [/forbidden/i, "Você não tem permissão para realizar esta ação."],
  [/network error|failed to fetch/i, "Não foi possível conectar ao servidor. Tente novamente."],
  [/failed to load|load failed/i, "Não foi possível carregar os dados. Tente novamente."],
  [/invalid time value/i, "Foi encontrada uma data inválida."],
  [/invalid date/i, "A data informada é inválida."],
  [/not found/i, "O recurso solicitado não foi encontrado."],
  [/already exists|duplicate/i, "Este registro já existe."],
  [/email.*already|already.*email/i, "Este e-mail já está cadastrado."],
  [/invalid login credentials|invalid credentials/i, "E-mail ou senha incorretos."],
  [/user not found/i, "E-mail ou senha incorretos."],
  [/password.*weak/i, "A senha informada não atende aos requisitos de segurança."],
];

export function translateErrorMessage(error, fallback = "Ocorreu um erro inesperado. Tente novamente.") {
  const message = typeof error === "string"
    ? error
    : error?.message || error?.error || "";

  const normalized = String(message || "").trim();
  if (!normalized) return fallback;

  const translated = ERROR_MESSAGES.find(([pattern]) => pattern.test(normalized));
  if (translated) return translated[1];

  // Mensagens que já estão em português são mantidas.
  if (/[áàãâéêíóôõúç]/i.test(normalized) || /\b(não|erro|falha|senha|e-mail|usuário|dados|conta|autenticação|permissão)\b/i.test(normalized)) {
    return normalized;
  }

  return fallback;
}
