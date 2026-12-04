import { describe, expect, it } from "vitest";
import { resolveLoginFailure } from "../backend/login-auth.js";

describe("erros do login", () => {
  it.each([
    { code: "invalid_credentials", message: "Invalid login credentials" },
    { code: "user_not_found", message: "User not found" },
    { code: "", message: "Invalid credentials" },
  ])("não revela se o problema está no e-mail ou na senha", (authError) => {
    const result = resolveLoginFailure({ error: authError });

    expect(result).toEqual({
      status: 401,
      body: {
        error: "E-mail ou senha incorretos.",
        code: "INVALID_CREDENTIALS",
      },
    });
  });

  it("mantém erros de estado da conta específicos", () => {
    const result = resolveLoginFailure({
      error: { code: "email_not_confirmed" },
    });

    expect(result.status).toBe(403);
    expect(result.body.code).toBe("EMAIL_NOT_CONFIRMED");
  });

  it("mantém falhas do serviço separadas de erros de credencial", () => {
    const result = resolveLoginFailure({
      error: { status: 500, message: "Auth service unavailable" },
    });

    expect(result.status).toBe(503);
    expect(result.body.code).toBe("LOGIN_SYSTEM_ERROR");
  });
});
