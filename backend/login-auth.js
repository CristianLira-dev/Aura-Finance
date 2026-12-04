const INVALID_CREDENTIAL_CODES = new Set(["invalid_credentials", "user_not_found"]);

function getAuthCode(error) {
  return String(error?.code || "").trim().toLowerCase();
}

export async function resolveLoginFailure({ email, error, findUserByEmail }) {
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

  const invalidCredentials = INVALID_CREDENTIAL_CODES.has(code)
    || /invalid login credentials|invalid credentials/i.test(String(error?.message || ""));

  if (invalidCredentials) {
    const user = await findUserByEmail(email);

    if (!user) {
      return {
        status: 401,
        body: {
          error: "Não encontramos uma conta cadastrada com este e-mail.",
          code: "EMAIL_NOT_FOUND",
        },
      };
    }

    return {
      status: 401,
      body: {
        error: "A senha informada está incorreta.",
        code: "INVALID_PASSWORD",
      },
    };
  }

  return {
    status: Number(error?.status) >= 400 && Number(error?.status) < 500 ? Number(error.status) : 401,
    body: {
      error: "Não foi possível entrar na sua conta. Tente novamente.",
      code: "LOGIN_FAILED",
    },
  };
}
