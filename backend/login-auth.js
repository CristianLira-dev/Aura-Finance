function getAuthCode(error) {
  return String(error?.code || "").trim().toLowerCase();
}

export function resolveLoginFailure({ error }) {
  const code = getAuthCode(error);

  if (code === "email_not_confirmed") {
    return {
      status: 403,
      body: {
        error: "Seu e-mail ainda não foi confirmado. Confirme o código enviado antes de entrar.",
        code: "EMAIL_NOT_CONFIRMED",
      },
    };
  }

  if (code === "user_banned") {
    return {
      status: 403,
      body: {
        error: "Esta conta está temporariamente bloqueada.",
        code: "ACCOUNT_BLOCKED",
      },
    };
  }

  if (code === "over_request_rate_limit") {
    return {
      status: 429,
      body: {
        error: "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.",
        code: "LOGIN_RATE_LIMIT",
      },
    };
  }

  const status = Number(error?.status);
  if (Number.isFinite(status) && status >= 500) {
    return {
      status: 503,
      body: {
        error: "Não foi possível entrar na sua conta devido a uma falha no serviço. Tente novamente.",
        code: "LOGIN_SYSTEM_ERROR",
      },
    };
  }

  return {
    status: 401,
    body: {
      error: "E-mail ou senha incorretos.",
      code: "INVALID_CREDENTIALS",
    },
  };
}
