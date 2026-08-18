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

function normalizeRecipient(value) {
  const recipient = String(value || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(recipient)) {
    throw new Error("O destinatário do e-mail é inválido.");
  }
  return recipient;
}

function getEmailPayload({ to, subject, text, html }) {
  const payload = {
    from: String(process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim(),
    to: [normalizeRecipient(to)],
    subject,
    text,
    html,
  };

  const replyTo = String(process.env.RESEND_REPLY_TO || "").trim();
  if (replyTo) payload.replyTo = replyTo;

  return payload;
}

function normalizeResendError(error) {
  const providerMessage = String(error?.message || "");
  const isTestRecipientRestriction = /only send testing emails to your own email address|verify a domain at resend\.com\/domains/i.test(providerMessage);

  if (isTestRecipientRestriction) {
    const friendlyError = new Error("O Resend está em modo de teste e só permite enviar para o e-mail autorizado da sua conta. Para enviar para clientes, verifique um domínio no Resend e use um remetente desse domínio.");
    friendlyError.code = "RESEND_TEST_RECIPIENT_RESTRICTED";
    friendlyError.cause = error;
    return friendlyError;
  }

  const wrappedError = new Error(providerMessage || "O Resend recusou o envio do e-mail.");
  wrappedError.code = error?.name || "RESEND_ERROR";
  wrappedError.cause = error;
  return wrappedError;
}

async function sendResendEmail({ to, subject, text, html }) {
  const resend = getResendClient();
  if (!resend) return { sent: false, skipped: true, reason: "API_KEY_RESEND não configurada." };

  const { data, error } = await resend.emails.send(getEmailPayload({ to, subject, text, html }));
  if (error) throw normalizeResendError(error);

  return { sent: true, id: data?.id || null };
}

function emailFrame({ title, content }) {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #17241e; max-width: 560px; margin: 0 auto;">
      <div style="background: #16845a; padding: 24px; color: #ffffff; border-radius: 14px 14px 0 0;">
        <strong style="font-size: 22px;">AuraFinance</strong>
      </div>
      <div style="border: 1px solid #d7e4dc; border-top: 0; padding: 28px; border-radius: 0 0 14px 14px;">
        <h1 style="font-size: 24px; margin: 0 0 16px;">${title}</h1>
        ${content}
      </div>
    </div>
  `.trim();
}

export function isResendConfigured() {
  return Boolean(getApiKey());
}

export function buildWelcomeEmail({ name }) {
  const safeName = escapeHtml(name || "usuário");
  return {
    subject: "Bem-vindo ao AuraFinance",
    text: `Olá, ${name || "usuário"}! Sua conta AuraFinance foi criada com sucesso.`,
    html: emailFrame({
      title: `Olá, ${safeName}.`,
      content: "<p>Sua conta foi criada com sucesso. Agora você pode organizar receitas, despesas e investimentos com mais clareza.</p><p style=\"margin-bottom: 0;\">Acesse o AuraFinance para começar a acompanhar sua vida financeira.</p>",
    }),
  };
}

export async function sendWelcomeEmail({ to, name }) {
  const email = buildWelcomeEmail({ name });
  return sendResendEmail({ to, ...email });
}

export function buildVerificationCodeEmail({ name, code, expiresInMinutes = 15 }) {
  const safeName = escapeHtml(name || "usuário");
  const safeCode = escapeHtml(code);
  return {
    subject: "Seu código de verificação AuraFinance",
    text: `Olá, ${name || "usuário"}! Seu código de verificação AuraFinance é ${code}. Ele expira em ${expiresInMinutes} minutos.`,
    html: emailFrame({
      title: `Confirme seu e-mail, ${safeName}.`,
      content: `<p>Use o código abaixo para confirmar seu e-mail:</p><p style="font-size: 34px; letter-spacing: 0.22em; font-weight: 800; color: #16845a; margin: 18px 0;">${safeCode}</p><p>Este código expira em ${expiresInMinutes} minutos e pode ser usado uma única vez.</p>`,
    }),
  };
}

export async function sendVerificationCodeEmail({ to, name, code, expiresInMinutes }) {
  const email = buildVerificationCodeEmail({ name, code, expiresInMinutes });
  return sendResendEmail({ to, ...email });
}

export function buildPasswordResetEmail({ name, resetUrl }) {
  const safeName = escapeHtml(name || "usuário");
  const safeResetUrl = escapeHtml(resetUrl);
  return {
    subject: "Redefina sua senha do AuraFinance",
    text: `Olá, ${name || "usuário"}! Acesse este link para redefinir sua senha: ${resetUrl}`,
    html: emailFrame({
      title: `Redefinição de senha, ${safeName}.`,
      content: `<p>Recebemos uma solicitação para redefinir sua senha.</p><p><a href="${safeResetUrl}" style="display: inline-block; padding: 12px 18px; border-radius: 8px; color: #ffffff; background: #16845a; text-decoration: none; font-weight: 700;">Redefinir senha</a></p><p>Se você não solicitou essa alteração, ignore este e-mail. O link é de uso único e expira conforme a configuração do Supabase.</p>`,
    }),
  };
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const email = buildPasswordResetEmail({ name, resetUrl });
  return sendResendEmail({ to, ...email });
}
