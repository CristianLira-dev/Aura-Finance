const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";
<<<<<<< HEAD
const DEFAULT_APP_URL = "http://localhost:5173";
=======
const DEFAULT_APP_URL = "https://aura-finance-system.vercel.app";
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da

let lastEmailSentAt = 0;
let emailQueue = Promise.resolve();

const TEMPLATE_ENV_KEYS = {
  welcome: "EMAILJS_TEMPLATE_WELCOME_ID",
  verification: "EMAILJS_TEMPLATE_VERIFICATION_ID",
  reset: "EMAILJS_TEMPLATE_RESET_ID",
};

function getEmailJsConfig(templateType) {
  const serviceId = String(process.env.EMAILJS_SERVICE_ID || "").trim();
  const publicKey = String(process.env.EMAILJS_PUBLIC_KEY || "").trim();
  const privateKey = String(process.env.EMAILJS_PRIVATE_KEY || "").trim();
  const templateEnvKey = TEMPLATE_ENV_KEYS[templateType];
  const templateId = String(templateEnvKey ? process.env[templateEnvKey] || "" : "").trim();

  return { serviceId, publicKey, privateKey, templateId, templateEnvKey };
}

function getMissingConfigMessage(templateType, config) {
  const missing = [];
  if (!config.serviceId) missing.push("EMAILJS_SERVICE_ID");
  if (!config.publicKey) missing.push("EMAILJS_PUBLIC_KEY");
  if (!config.templateId) missing.push(TEMPLATE_ENV_KEYS[templateType] || "EMAILJS_TEMPLATE_ID");
  return `Configure no .env: ${missing.join(", ")}.`;
}

export function isEmailDeliveryConfigured(templateType = "verification") {
  const config = getEmailJsConfig(templateType);
  return Boolean(config.serviceId && config.publicKey && config.templateId);
}

export function isEmailJsConfigured(templateType = "verification") {
  return isEmailDeliveryConfigured(templateType);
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

function buildTemplateParams({ to, name, subject, text, html, extra = {} }) {
  const normalizedTo = normalizeRecipient(to);
  const normalizedName = String(name || "usuário").trim();
  return {
    to_email: normalizedTo,
    to_name: normalizedName,
    email: normalizedTo,
    name: normalizedName,
    subject,
    message: text,
    message_html: html,
    html,
    app_url: String(process.env.PUBLIC_APP_URL || DEFAULT_APP_URL).trim(),
    current_year: String(new Date().getFullYear()),
    ...extra,
  };
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function enqueueEmail(task) {
  const next = emailQueue.then(async () => {
    const elapsed = Date.now() - lastEmailSentAt;
    const throttleMs = Math.max(0, Number(process.env.EMAILJS_RATE_LIMIT_MS || 1050));
    const delay = Math.max(0, throttleMs - elapsed);
    if (delay > 0) await wait(delay);
    const result = await task();
    lastEmailSentAt = Date.now();
    return result;
  });
  emailQueue = next.catch(() => undefined);
  return next;
}

function parseEmailJsError(status, body) {
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    parsed = null;
  }
  const providerMessage = String(parsed?.text || parsed?.error || body || "").trim();
  const error = new Error(providerMessage || `O EmailJS recusou o envio do e-mail (HTTP ${status}).`);
  error.code = "EMAILJS_SEND_FAILED";
  error.status = status;
  return error;
}

async function sendEmailJsTemplate({ templateType, to, name, email, extra = {} }) {
  const config = getEmailJsConfig(templateType);
  if (!config.serviceId || !config.publicKey || !config.templateId) {
    const error = new Error(getMissingConfigMessage(templateType, config));
    error.code = "EMAILJS_NOT_CONFIGURED";
    throw error;
  }

  const templateParams = buildTemplateParams({
    to,
    name,
    subject: email.subject,
    text: email.text,
    html: email.html,
    extra,
  });
  const payload = {
    service_id: config.serviceId,
    template_id: config.templateId,
    user_id: config.publicKey,
    template_params: templateParams,
  };
  if (config.privateKey) payload.accessToken = config.privateKey;

  return enqueueEmail(async () => {
    let response;
    try {
      response = await fetch(EMAILJS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (requestError) {
      const error = new Error(requestError.message || "Não foi possível conectar ao EmailJS.");
      error.code = "EMAILJS_NETWORK_ERROR";
      throw error;
    }

    const body = await response.text();
    if (!response.ok) throw parseEmailJsError(response.status, body);

    return { sent: true, id: body || null };
  });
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
  return sendEmailJsTemplate({ templateType: "welcome", to, name, email });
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
  return sendEmailJsTemplate({
    templateType: "verification",
    to,
    name,
    email,
    extra: { verification_code: code, expires_in_minutes: expiresInMinutes },
  });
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
  return sendEmailJsTemplate({
    templateType: "reset",
    to,
    name,
    email,
    extra: { reset_url: resetUrl },
  });
}
