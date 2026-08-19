import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.hoisted(() => vi.fn());
vi.stubGlobal("fetch", fetchMock);

import {
  buildPasswordResetEmail,
  buildVerificationCodeEmail,
  buildWelcomeEmail,
  isEmailDeliveryConfigured,
  sendVerificationCodeEmail,
  sendWelcomeEmail,
} from "../backend/email.js";

describe("EmailJS email service", () => {
  beforeEach(() => {
    process.env.EMAILJS_SERVICE_ID = "";
    process.env.EMAILJS_PUBLIC_KEY = "";
    process.env.EMAILJS_PRIVATE_KEY = "";
    process.env.EMAILJS_TEMPLATE_WELCOME_ID = "";
    process.env.EMAILJS_TEMPLATE_VERIFICATION_ID = "";
    process.env.EMAILJS_TEMPLATE_RESET_ID = "";
    process.env.EMAILJS_RATE_LIMIT_MS = "0";
    fetchMock.mockReset();
  });

  it("rejects sending when the EmailJS configuration is incomplete", async () => {
    expect(isEmailDeliveryConfigured()).toBe(false);
    await expect(sendWelcomeEmail({ to: "cristian@example.com", name: "Cristian" })).rejects.toMatchObject({
      code: "EMAILJS_NOT_CONFIGURED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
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

  it("sends a welcome email through the configured Gmail EmailJS service", async () => {
    process.env.EMAILJS_SERVICE_ID = "service_u2uhkto";
    process.env.EMAILJS_PUBLIC_KEY = "public_test_key";
    process.env.EMAILJS_TEMPLATE_WELCOME_ID = "template_welcome";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, text: async () => "OK" });

    await expect(sendWelcomeEmail({ to: "Cristian@Example.com", name: "Cristian" })).resolves.toEqual({
      sent: true,
      id: "OK",
    });

    expect(fetchMock).toHaveBeenCalledWith("https://api.emailjs.com/api/v1.0/email/send", expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }));

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload).toMatchObject({
      service_id: "service_u2uhkto",
      template_id: "template_welcome",
      user_id: "public_test_key",
      template_params: {
        to_email: "cristian@example.com",
        to_name: "Cristian",
        email: "cristian@example.com",
        name: "Cristian",
      },
    });
  });

  it("sends the five-digit code and expiration as EmailJS template parameters", async () => {
    process.env.EMAILJS_SERVICE_ID = "service_u2uhkto";
    process.env.EMAILJS_PUBLIC_KEY = "public_test_key";
    process.env.EMAILJS_TEMPLATE_VERIFICATION_ID = "template_verification";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, text: async () => "OK" });

    await sendVerificationCodeEmail({ to: "cliente@example.com", name: "Cliente", code: "48291", expiresInMinutes: 15 });

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.template_id).toBe("template_verification");
    expect(payload.template_params).toMatchObject({
      to_email: "cliente@example.com",
      verification_code: "48291",
      expires_in_minutes: 15,
    });
  });

  it("returns the EmailJS provider error without hiding the failure", async () => {
    process.env.EMAILJS_SERVICE_ID = "service_u2uhkto";
    process.env.EMAILJS_PUBLIC_KEY = "public_test_key";
    process.env.EMAILJS_TEMPLATE_WELCOME_ID = "template_welcome";
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => "The template is invalid" });

    await expect(sendWelcomeEmail({ to: "cristian@example.com", name: "Cristian" })).rejects.toMatchObject({
      code: "EMAILJS_SEND_FAILED",
      status: 400,
      message: "The template is invalid",
    });
  });
});
