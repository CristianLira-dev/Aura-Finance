import { describe, expect, it, vi } from "vitest";
import { resolveLoginFailure } from "../backend/login-auth.js";

describe("erros específicos do login", () => {
  it("informa quando o e-mail não está cadastrado", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue(null);
    const result = await resolveLoginFailure({
      email: "naoexiste@example.com",
      error: { code: "invalid_credentials", message: "Invalid login credentials" },
      findUserByEmail,
    });

    expect(result).toEqual({
      status: 401,
      body: {
        error: "Não encontramos uma conta cadastrada com este e-mail.",
        code: "EMAIL_NOT_FOUND",
      },
    });
    expect(findUserByEmail).toHaveBeenCalledWith("naoexiste@example.com");
  });

  it("informa senha incorreta quando o e-mail existe", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue({ id: "user-1" });
    const result = await resolveLoginFailure({
      email: "user@example.com",
      error: { code: "invalid_credentials", message: "Invalid login credentials" },
      findUserByEmail,
    });

    expect(result.body).toEqual({
      error: "A senha informada está incorreta.",
      code: "INVALID_PASSWORD",
    });
  });

  it("preserva a orientação de confirmação de e-mail sem fazer busca administrativa", async () => {
    const findUserByEmail = vi.fn();
    const result = await resolveLoginFailure({
      email: "user@example.com",
      error: { code: "email_not_confirmed" },
      findUserByEmail,
    });

    expect(result.status).toBe(403);
    expect(result.body.code).toBe("EMAIL_NOT_CONFIRMED");
    expect(findUserByEmail).not.toHaveBeenCalled();
  });
});
