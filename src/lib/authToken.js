const AUTH_TOKEN_KEY = "authToken";
const AUTH_NAME_KEY = "authName";
const AUTH_EMAIL_KEY = "authEmail";
const DEFAULT_CLOCK_TOLERANCE_SECONDS = 30;
const MAX_TOKEN_LENGTH = 16_384;

function decodeBase64Url(segment) {
  const normalized = String(segment || "").replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 ? "=".repeat(4 - (normalized.length % 4)) : "";
  const binary = globalThis.atob(`${normalized}${padding}`);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function parseSegment(segment) {
  return JSON.parse(decodeBase64Url(segment));
}

function includesAudience(audience, expected) {
  if (Array.isArray(audience)) return audience.includes(expected);
  return audience === expected;
}

function invalid(reason) {
  return {
    valid: false,
    reason,
    token: "",
    header: null,
    claims: null,
    expiresAt: null,
    secondsRemaining: 0,
  };
}

/**
 * Validação local de formato e tempo do JWT. Ela não substitui a validação de
 * assinatura feita pelo backend/Supabase; serve para impedir que o frontend
 * aceite tokens claramente inválidos ou expirados antes de chamar a API.
 */
export function inspectJwtAccessToken(token, {
  nowSeconds = Math.floor(Date.now() / 1000),
  clockToleranceSeconds = DEFAULT_CLOCK_TOLERANCE_SECONDS,
  minValiditySeconds = 0,
} = {}) {
  const normalized = typeof token === "string" ? token.trim() : "";
  if (!normalized) return invalid("missing");
  if (normalized.length > MAX_TOKEN_LENGTH || /\s/.test(normalized)) return invalid("malformed");

  const segments = normalized.split(".");
  if (segments.length !== 3 || segments.some((segment) => !segment)) return invalid("malformed");

  let header;
  let claims;
  try {
    header = parseSegment(segments[0]);
    claims = parseSegment(segments[1]);
  } catch {
    return invalid("malformed");
  }

  if (!header || typeof header !== "object" || !claims || typeof claims !== "object") return invalid("malformed");
  const algorithm = String(header.alg || "").trim();
  if (!algorithm || algorithm.toLowerCase() === "none") return invalid("algorithm");
  if (typeof claims.sub !== "string" || !claims.sub.trim()) return invalid("subject");

  const exp = Number(claims.exp);
  if (!Number.isFinite(exp)) return invalid("expiration");
  if (exp <= nowSeconds - clockToleranceSeconds) return invalid("expired");
  if (minValiditySeconds > 0 && exp <= nowSeconds + minValiditySeconds) return invalid("expiring");

  if (claims.nbf !== undefined && Number.isFinite(Number(claims.nbf))
    && Number(claims.nbf) > nowSeconds + clockToleranceSeconds) return invalid("not_active");
  if (claims.iat !== undefined && Number.isFinite(Number(claims.iat))
    && Number(claims.iat) > nowSeconds + clockToleranceSeconds) return invalid("issued_in_future");
  if (claims.role !== undefined && claims.role !== "authenticated") return invalid("role");
  if (claims.aud !== undefined && !includesAudience(claims.aud, "authenticated")) return invalid("audience");

  return {
    valid: true,
    reason: null,
    token: normalized,
    header,
    claims,
    expiresAt: exp * 1000,
    secondsRemaining: Math.max(0, exp - nowSeconds),
  };
}

export function storeAuthSession({ token, name, email }, storage = globalThis.localStorage) {
  const inspection = inspectJwtAccessToken(token);
  if (!inspection.valid) {
    const error = new Error("O servidor retornou um token de sessão inválido ou expirado.");
    error.code = inspection.reason === "expired" ? "AUTH_TOKEN_EXPIRED" : "AUTH_TOKEN_INVALID";
    throw error;
  }

  storage.setItem(AUTH_TOKEN_KEY, inspection.token);
  if (name) storage.setItem(AUTH_NAME_KEY, String(name));
  if (email) storage.setItem(AUTH_EMAIL_KEY, String(email));
  return inspection;
}

export function clearAuthSession(storage = globalThis.localStorage, { preserveEmail = true } = {}) {
  storage.removeItem(AUTH_TOKEN_KEY);
  storage.removeItem(AUTH_NAME_KEY);
  if (!preserveEmail) storage.removeItem(AUTH_EMAIL_KEY);
}

export function getStoredAuthToken(storage = globalThis.localStorage, options = {}) {
  const token = storage.getItem(AUTH_TOKEN_KEY);
  const inspection = inspectJwtAccessToken(token, options);
  if (inspection.valid) return inspection.token;

  clearAuthSession(storage, { preserveEmail: true });
  return "";
}

export function getStoredAuthInspection(storage = globalThis.localStorage, options = {}) {
  return inspectJwtAccessToken(storage.getItem(AUTH_TOKEN_KEY), options);
}

export {
  AUTH_EMAIL_KEY,
  AUTH_NAME_KEY,
  AUTH_TOKEN_KEY,
  DEFAULT_CLOCK_TOLERANCE_SECONDS,
  MAX_TOKEN_LENGTH,
};
