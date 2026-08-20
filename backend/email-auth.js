import crypto from "node:crypto";
import { getSupabaseAdmin, getSupabasePublic } from "./supabase.js";
import {
  isEmailDeliveryConfigured,
  sendPasswordResetEmail,
  sendVerificationCodeEmail,
  sendWelcomeEmail,
} from "./email.js";

export const EMAIL_CODE_TTL_MINUTES = 15;
export const EMAIL_CODE_MAX_ATTEMPTS = 5;
export const EMAIL_CODE_RESEND_INTERVAL_SECONDS = 60;
export const EMAIL_VERIFICATION_INTERVAL_DAYS = 30;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export class EmailAuthError extends Error {
  constructor(message, statusCode = 400, code = "EMAIL_AUTH_ERROR") {
    super(message);
    this.name = "EmailAuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 320) {
    throw new EmailAuthError("Informe um e-mail válido.", 400, "INVALID_EMAIL");
  }
  return email;
}

<<<<<<< HEAD
=======
export function isEmailVerificationExempt(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const exemptEmails = String(process.env.EMAIL_VERIFICATION_EXEMPT_EMAILS || "")
    .split(",")
    .map((candidate) => candidate.trim().toLowerCase())
    .filter((candidate) => EMAIL_PATTERN.test(candidate));

  return exemptEmails.includes(normalizedEmail);
}

>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
export function generateVerificationCode(randomInt = crypto.randomInt) {
  return String(randomInt(10000, 100000));
}

function getCodeSecret() {
  const secret = String(process.env.EMAIL_VERIFICATION_SECRET || process.env.SUPABASE_SECRET_KEY || "").trim();
  if (!secret) throw new EmailAuthError("EMAIL_VERIFICATION_SECRET não está configurada.", 500, "EMAIL_AUTH_NOT_CONFIGURED");
  return secret;
}

export function hashVerificationCode(code) {
  return crypto.createHash("sha256").update(`${getCodeSecret()}:${code}`).digest("hex");
}

function safeHashEqual(left, right) {
  const leftBuffer = Buffer.from(String(left || ""), "utf8");
  const rightBuffer = Buffer.from(String(right || ""), "utf8");
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function databaseError(error) {
  return new EmailAuthError(error?.message || "Falha ao acessar o fluxo de autenticação por e-mail.", 500, "EMAIL_AUTH_DATABASE_ERROR");
}

function ensureEmailDelivery(templateType = "verification") {
  if (!isEmailDeliveryConfigured(templateType)) {
    throw new EmailAuthError("Configure EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY e o template correspondente do EmailJS para ativar este e-mail.", 503, "EMAIL_DELIVERY_NOT_CONFIGURED");
  }
}

export async function findAuthUserByEmail(email) {
  const admin = getSupabaseAdmin();
  let page = 1;
  const perPage = 1000;

  while (page <= 100) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw databaseError(error);

    const user = data.users.find((candidate) => String(candidate.email || "").toLowerCase() === email);
    if (user) return user;
    if (!data.nextPage || data.nextPage === page) return null;
    page = data.nextPage;
  }

  return null;
}

async function findLatestChallenge(userId, onlyActive = false) {
  let query = getSupabaseAdmin()
    .from("auth_codes")
    .select("id, user_id, email, purpose, code_hash, expires_at, attempts, consumed_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (onlyActive) {
    query = query.is("consumed_at", null).gt("expires_at", new Date().toISOString());
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw databaseError(error);
  return data;
}

async function expireOpenChallenges(userId) {
  const { error } = await getSupabaseAdmin()
    .from("auth_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("consumed_at", null);
  if (error) throw databaseError(error);
}

<<<<<<< HEAD
export async function isEmailVerificationDue(userId) {
=======
export async function isEmailVerificationDue(userId, email = "") {
  if (isEmailVerificationExempt(email)) return false;

>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
  const { data, error } = await getSupabaseAdmin()
    .from("email_verification_status")
    .select("last_verified_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw databaseError(error);
  if (!data?.last_verified_at) return true;

  const age = Date.now() - new Date(data.last_verified_at).getTime();
  return age >= EMAIL_VERIFICATION_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
}

export async function createEmailVerificationChallenge({ userId, email, name, purpose = "signup", sendWelcome = false }) {
  ensureEmailDelivery();
  const normalizedEmail = normalizeEmail(email);
  const existing = await findLatestChallenge(userId, true);
  if (existing) {
    const retryAfter = Math.max(1, EMAIL_CODE_RESEND_INTERVAL_SECONDS - Math.floor((Date.now() - new Date(existing.created_at).getTime()) / 1000));
    throw new EmailAuthError(`Um código já foi enviado. Aguarde ${retryAfter} segundos para solicitar outro.`, 429, "EMAIL_CODE_RATE_LIMIT");
  }

  await expireOpenChallenges(userId);

  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + EMAIL_CODE_TTL_MINUTES * 60 * 1000).toISOString();
  const codeHash = hashVerificationCode(code);
  const { data: challenge, error } = await getSupabaseAdmin()
    .from("auth_codes")
    .insert({
      user_id: userId,
      email: normalizedEmail,
      purpose,
      code_hash: codeHash,
      expires_at: expiresAt,
    })
    .select("id, expires_at")
    .single();
  if (error) throw databaseError(error);

  try {
    await sendVerificationCodeEmail({
      to: normalizedEmail,
      name,
      code,
      expiresInMinutes: EMAIL_CODE_TTL_MINUTES,
    });
    if (sendWelcome) {
      void sendWelcomeEmail({ to: normalizedEmail, name }).catch((welcomeError) => {
        console.warn("[Email] Falha ao enviar boas-vindas:", welcomeError.message);
      });
    }
  } catch (sendError) {
    await getSupabaseAdmin().from("auth_codes").delete().eq("id", challenge.id);
    throw new EmailAuthError(sendError.message || "Não foi possível enviar o código de verificação.", 502, "EMAIL_DELIVERY_FAILED");
  }

  return {
    challengeId: challenge.id,
    email: normalizedEmail,
    expiresAt: challenge.expires_at,
    purpose,
  };
}

export async function verifyEmailCode({ email, code }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedCode = String(code || "").replace(/\D/g, "");
  if (!/^\d{5}$/.test(normalizedCode)) {
    throw new EmailAuthError("Informe o código de 5 dígitos.", 400, "INVALID_EMAIL_CODE");
  }

  const user = await findAuthUserByEmail(normalizedEmail);
  if (!user) throw new EmailAuthError("Código inválido ou expirado.", 400, "INVALID_EMAIL_CODE");

  const challenge = await findLatestChallenge(user.id, false);
  if (!challenge || challenge.email !== normalizedEmail || challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now()) {
    throw new EmailAuthError("Código inválido ou expirado.", 400, "INVALID_EMAIL_CODE");
  }
  if (challenge.attempts >= EMAIL_CODE_MAX_ATTEMPTS) {
    throw new EmailAuthError("Limite de tentativas atingido. Solicite um novo código.", 429, "EMAIL_CODE_ATTEMPTS_EXCEEDED");
  }

  const matches = safeHashEqual(hashVerificationCode(normalizedCode), challenge.code_hash);
  if (!matches) {
    const nextAttempts = challenge.attempts + 1;
    const { error } = await getSupabaseAdmin()
      .from("auth_codes")
      .update({ attempts: nextAttempts })
      .eq("id", challenge.id)
      .lt("attempts", EMAIL_CODE_MAX_ATTEMPTS);
    if (error) throw databaseError(error);
    throw new EmailAuthError("Código inválido ou expirado.", nextAttempts >= EMAIL_CODE_MAX_ATTEMPTS ? 429 : 400, "INVALID_EMAIL_CODE");
  }

  const verifiedAt = new Date().toISOString();
  const { error: consumeError } = await getSupabaseAdmin()
    .from("auth_codes")
    .update({ consumed_at: verifiedAt })
    .eq("id", challenge.id)
    .is("consumed_at", null);
  if (consumeError) throw databaseError(consumeError);

  const { error: statusError } = await getSupabaseAdmin()
    .from("email_verification_status")
    .upsert({ user_id: user.id, email: normalizedEmail, last_verified_at: verifiedAt }, { onConflict: "user_id" });
  if (statusError) throw databaseError(statusError);

  const { error: confirmError } = await getSupabaseAdmin().auth.admin.updateUserById(user.id, { email_confirm: true });
  if (confirmError) throw databaseError(confirmError);

  return { userId: user.id, email: normalizedEmail, purpose: challenge.purpose };
}

export async function requestPasswordReset({ email, publicAppUrl }) {
  ensureEmailDelivery("reset");
  const normalizedEmail = normalizeEmail(email);
  const user = await findAuthUserByEmail(normalizedEmail);

  if (!user) return { accepted: true };

  const appUrl = new URL(publicAppUrl);
  const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({
    type: "recovery",
    email: normalizedEmail,
  });
  if (error || !data?.properties?.hashed_token) throw databaseError(error || new Error("Não foi possível gerar o link de recuperação."));

  const resetUrl = new URL("/resetpassword", appUrl.origin);
  resetUrl.searchParams.set("email_client", normalizedEmail);
  resetUrl.searchParams.set("token_hash", data.properties.hashed_token);

  try {
    await sendPasswordResetEmail({
      to: normalizedEmail,
      name: user.user_metadata?.name || normalizedEmail,
      resetUrl: resetUrl.toString(),
    });
  } catch (sendError) {
    throw new EmailAuthError(sendError.message || "Não foi possível enviar o link de recuperação.", 502, "EMAIL_DELIVERY_FAILED");
  }

  return { accepted: true };
}

export async function completePasswordReset({ email, tokenHash, password }) {
  const normalizedEmail = normalizeEmail(email);
  if (typeof tokenHash !== "string" || tokenHash.length < 20 || tokenHash.length > 512) {
    throw new EmailAuthError("O link de recuperação é inválido.", 400, "INVALID_RESET_TOKEN");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new EmailAuthError("A senha deve ter entre 8 e 128 caracteres.", 400, "INVALID_PASSWORD");
  }

  const { data, error } = await getSupabasePublic().auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
  if (error || !data?.user) throw new EmailAuthError("O link de recuperação é inválido ou expirou.", 400, "INVALID_RESET_TOKEN");

  const verifiedUserEmail = String(data.user.email || "").toLowerCase();
  if (verifiedUserEmail !== normalizedEmail) {
    throw new EmailAuthError("O link de recuperação não corresponde ao e-mail informado.", 400, "INVALID_RESET_TOKEN");
  }

  const { error: updateError } = await getSupabaseAdmin().auth.admin.updateUserById(data.user.id, { password });
  if (updateError) throw new EmailAuthError(updateError.message || "Não foi possível atualizar a senha.", 400, "PASSWORD_RESET_FAILED");

  return { updated: true };
}
