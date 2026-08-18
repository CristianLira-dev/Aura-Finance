import { Resend } from "resend";

const DEFAULT_FROM_EMAIL = "onboarding@resend.dev";

let resendClient;
let initializedApiKey = "";

function getApiKey() {
  return String(process.env.API_KEY_RESEND || process.env.RESEND_API_KEY || "").trim();
}

function getResendClient() {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  if (!resendClient || initializedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    initializedApiKey = apiKey;
  }

  return resendClient;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function isResendConfigured() {
  return Boolean(getApiKey());
}

export function buildWelcomeEmail({ name }) {
  const safeName = escapeHtml(name || "usuário");

  return {
    subject: "Bem-vindo ao AuraFinance",
    text: `Olá, ${name || "usuário"}! Sua conta AuraFinance foi criada com sucesso.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #17241e; max-width: 560px; margin: 0 auto;">
        <div style="background: #16845a; padding: 24px; color: #ffffff; border-radius: 14px 14px 0 0;">
          <strong style="font-size: 22px;">AuraFinance</strong>
        </div>
        <div style="border: 1px solid #d7e4dc; border-top: 0; padding: 28px; border-radius: 0 0 14px 14px;">
          <h1 style="font-size: 24px; margin: 0 0 16px;">Olá, ${safeName}.</h1>
          <p>Sua conta foi criada com sucesso. Agora você pode organizar receitas, despesas e investimentos com mais clareza.</p>
          <p style="margin-bottom: 0;">Acesse o AuraFinance para começar a acompanhar sua vida financeira.</p>
        </div>
      </div>
    `.trim(),
  };
}

export async function sendWelcomeEmail({ to, name }) {
  const resend = getResendClient();
  if (!resend) return { sent: false, skipped: true, reason: "API_KEY_RESEND não configurada." };

  const recipient = String(to || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(recipient)) {
    throw new Error("O destinatário do e-mail é inválido.");
  }

  const email = buildWelcomeEmail({ name });
  const payload = {
    from: String(process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim(),
    to: [recipient],
    subject: email.subject,
    text: email.text,
    html: email.html,
  };

  const replyTo = String(process.env.RESEND_REPLY_TO || "").trim();
  if (replyTo) payload.replyTo = replyTo;

  const { data, error } = await resend.emails.send(payload);
  if (error) {
    const wrappedError = new Error(error.message || "O Resend recusou o envio do e-mail.");
    wrappedError.code = error.name || "RESEND_ERROR";
    throw wrappedError;
  }

  return { sent: true, id: data?.id || null };
}
