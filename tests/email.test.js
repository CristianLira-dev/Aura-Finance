import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.hoisted(() => vi.fn());
const resendMock = vi.hoisted(() => vi.fn(function MockResend() {
  this.emails = { send: sendMock };
}));

vi.mock("resend", () => ({ Resend: resendMock }));

import {
  buildPasswordResetEmail,
  buildVerificationCodeEmail,
  buildWelcomeEmail,
  isResendConfigured,
  sendWelcomeEmail,
} from "../backend/email.js";

describe("Resend email service", () => {
  beforeEach(() => {
    process.env.API_KEY_RESEND = "";
    process.env.RESEND_API_KEY = "";
    process.env.RESEND_FROM_EMAIL = "";
    process.env.RESEND_REPLY_TO = "";
    sendMock.mockReset();
    resendMock.mockClear();
  });

  it("skips sending when the API key is not configured", async () => {
    expect(isResendConfigured()).toBe(false);
    await expect(sendWelcomeEmail({ to: "cristian@example.com", name: "Cristian" })).resolves.toMatchObject({
      sent: false,
      skipped: true,
    });
    expect(resendMock).not.toHaveBeenCalled();
  });

  it("escapes user content in the welcome email HTML", () => {
    const email = buildWelcomeEmail({ name: "<Cristian & Filho>" });

    expect(email.text).toContain("<Cristian & Filho>");
    expect(email.html).toContain("&lt;Cristian &amp; Filho&gt;");
    expect(email.html).not.toContain("<Cristian & Filho>");
  });

  it("builds verification and reset email content without leaking unsafe HTML", () => {
    const verification = buildVerificationCodeEmail({ name: "Cristian", code: "12345" });
    const reset = buildPasswordResetEmail({ name: "Cristian", resetUrl: "http://localhost:5173/resetpassword?email_client=cristian@example.com&token_hash=abc" });

    expect(verification.subject).toContain("verificação");
    expect(verification.text).toContain("12345");
    expect(verification.html).toContain("12345");
    expect(reset.subject).toContain("senha");
    expect(reset.text).toContain("token_hash=abc");
    expect(reset.html).toContain("Redefinir senha");
  });

  it("sends a welcome email through Resend with backend configuration", async () => {
    process.env.API_KEY_RESEND = "re_test_key";
    process.env.RESEND_FROM_EMAIL = "AuraFinance <onboarding@resend.dev>";
    process.env.RESEND_REPLY_TO = "suporte@example.com";
    sendMock.mockResolvedValueOnce({ data: { id: "email_123" }, error: null });

    await expect(sendWelcomeEmail({ to: "Cristian@Example.com", name: "Cristian" })).resolves.toEqual({
      sent: true,
      id: "email_123",
    });

    expect(resendMock).toHaveBeenCalledWith("re_test_key");
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({
      from: "AuraFinance <onboarding@resend.dev>",
      to: ["cristian@example.com"],
      replyTo: "suporte@example.com",
      subject: "Bem-vindo ao AuraFinance",
    }));
  });

  it("propagates provider errors so callers can log them", async () => {
    process.env.API_KEY_RESEND = "re_test_key";
    sendMock.mockResolvedValueOnce({ data: null, error: { name: "validation_error", message: "Remetente inválido" } });

    await expect(sendWelcomeEmail({ to: "cristian@example.com", name: "Cristian" })).rejects.toThrow("Remetente inválido");
  });

  it("explains the Resend testing-recipient restriction", async () => {
    process.env.API_KEY_RESEND = "re_test_key";
    sendMock.mockResolvedValueOnce({
      data: null,
      error: {
        name: "validation_error",
        message: "You can only send testing emails to your own email address (cristianfilho2008@outlook.com). To send emails to other recipients, please verify a domain at resend.com/domains.",
      },
    });

    await expect(sendWelcomeEmail({ to: "cliente@example.com", name: "Cliente" })).rejects.toMatchObject({
      code: "RESEND_TEST_RECIPIENT_RESTRICTED",
      message: "O Resend está em modo de teste e só permite enviar para o e-mail autorizado da sua conta. Para enviar para clientes, verifique um domínio no Resend e use um remetente desse domínio.",
    });
  });
});
