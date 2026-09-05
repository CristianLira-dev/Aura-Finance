import jwt from "jsonwebtoken";

const MAX_TOKEN_LENGTH = 16_384;
const DEFAULT_CLOCK_TOLERANCE_SECONDS = 30;
const AUTHENTICATED_AUDIENCE = "authenticated";
const AUTHENTICATED_ROLE = "authenticated";

function includesAudience(audience, expected) {
  if (Array.isArray(audience)) return audience.includes(expected);
  return audience === expected;
}

function invalid(reason, message) {
  return {
    valid: false,
    reason,
    message,
    token: "",
    header: null,
    claims: null,
    expiresAt: null,
  };
}

/**
 * Faz somente a validação estrutural/temporal do JWT antes da chamada ao Supabase.
 * A assinatura NÃO é considerada válida por este método. A verificação criptográfica
 * continua sendo feita pelo Supabase em auth.getUser(token).
 */
export function inspectJwtAccessToken(token, {
  nowSeconds = Math.floor(Date.now() / 1000),
  clockToleranceSeconds = DEFAULT_CLOCK_TOLERANCE_SECONDS,
} = {}) {
  const normalized = typeof token === "string" ? token.trim() : "";

  if (!normalized) return invalid("missing", "Token de acesso ausente.");
  if (normalized.length > MAX_TOKEN_LENGTH || /\s/.test(normalized)) {
    return invalid("malformed", "Token de acesso malformado.");
  }

  const segments = normalized.split(".");
  if (segments.length !== 3 || segments.some((segment) => !segment)) {
    return invalid("malformed", "Token JWT malformado.");
  }

  let decoded;
  try {
    decoded = jwt.decode(normalized, { complete: true });
  } catch {
    return invalid("malformed", "Token JWT malformado.");
  }

  if (!decoded || typeof decoded !== "object" || !decoded.header || !decoded.payload || typeof decoded.payload !== "object") {
    return invalid("malformed", "Token JWT malformado.");
  }

  const { header, payload: claims } = decoded;
  const algorithm = String(header.alg || "").trim();
  if (!algorithm || algorithm.toLowerCase() === "none") {
    return invalid("algorithm", "Algoritmo JWT inválido.");
  }

  if (typeof claims.sub !== "string" || !claims.sub.trim()) {
    return invalid("subject", "Token JWT sem identificador de usuário.");
  }

  if (!Number.isFinite(Number(claims.exp))) {
    return invalid("expiration", "Token JWT sem expiração válida.");
  }

  const exp = Number(claims.exp);
  if (exp <= nowSeconds - clockToleranceSeconds) {
    return invalid("expired", "Sessão expirada.");
  }

  if (claims.nbf !== undefined && Number.isFinite(Number(claims.nbf))
    && Number(claims.nbf) > nowSeconds + clockToleranceSeconds) {
    return invalid("not_active", "Token JWT ainda não está ativo.");
  }

  if (claims.iat !== undefined && Number.isFinite(Number(claims.iat))
    && Number(claims.iat) > nowSeconds + clockToleranceSeconds) {
    return invalid("issued_in_future", "Token JWT possui data de emissão inválida.");
  }

  if (claims.role !== undefined && claims.role !== AUTHENTICATED_ROLE) {
    return invalid("role", "Token JWT não possui o papel de usuário autenticado.");
  }

  if (claims.aud !== undefined && !includesAudience(claims.aud, AUTHENTICATED_AUDIENCE)) {
    return invalid("audience", "Token JWT destinado a outro público.");
  }

  return {
    valid: true,
    reason: null,
    message: null,
    token: normalized,
    header,
    claims,
    expiresAt: exp * 1000,
  };
}

export function createJwtValidationError(inspection) {
  const error = new Error(inspection?.message || "Sessão inválida ou expirada.");
  error.code = inspection?.reason === "expired" ? "AUTH_TOKEN_EXPIRED" : "AUTH_TOKEN_INVALID";
  error.statusCode = 401;
  return error;
}

export function assertJwtAccessToken(token, options) {
  const inspection = inspectJwtAccessToken(token, options);
  if (!inspection.valid) throw createJwtValidationError(inspection);
  return inspection;
}

export {
  AUTHENTICATED_AUDIENCE,
  AUTHENTICATED_ROLE,
  DEFAULT_CLOCK_TOLERANCE_SECONDS,
  MAX_TOKEN_LENGTH,
};
