import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { inspectJwtAccessToken as inspectServerJwt } from "../backend/jwt-token";
import {
  getStoredAuthToken,
  inspectJwtAccessToken as inspectClientJwt,
  storeAuthSession,
} from "../src/lib/authToken";

const NOW_SECONDS = 1_800_000_000;
const USER_ID = "11111111-1111-4111-8111-111111111111";
const TEST_SECRET = "jwt-tests-only-secret";

function signToken(overrides = {}) {
  return jwt.sign({
    sub: USER_ID,
    aud: "authenticated",
    role: "authenticated",
    iat: NOW_SECONDS - 10,
    exp: NOW_SECONDS + 3600,
    ...overrides,
  }, TEST_SECRET, { algorithm: "HS256" });
}

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

describe("JWT access token validation", () => {
  it("aceita um access token autenticado com expiração futura", () => {
    const token = signToken();
    const options = { nowSeconds: NOW_SECONDS, clockToleranceSeconds: 0 };

    const server = inspectServerJwt(token, options);
    const client = inspectClientJwt(token, options);

    expect(server.valid).toBe(true);
    expect(server.claims.sub).toBe(USER_ID);
    expect(server.expiresAt).toBe((NOW_SECONDS + 3600) * 1000);
    expect(client.valid).toBe(true);
    expect(client.secondsRemaining).toBe(3600);
  });

  it("rejeita token expirado no frontend e no backend", () => {
    const token = signToken({ exp: NOW_SECONDS - 1 });
    const options = { nowSeconds: NOW_SECONDS, clockToleranceSeconds: 0 };

    expect(inspectServerJwt(token, options)).toMatchObject({ valid: false, reason: "expired" });
    expect(inspectClientJwt(token, options)).toMatchObject({ valid: false, reason: "expired" });
  });

  it("rejeita token sem subject, com audience ou role inválidos", () => {
    const options = { nowSeconds: NOW_SECONDS, clockToleranceSeconds: 0 };

    expect(inspectServerJwt(signToken({ sub: "" }), options).reason).toBe("subject");
    expect(inspectClientJwt(signToken({ aud: "service_role" }), options).reason).toBe("audience");
    expect(inspectServerJwt(signToken({ role: "service_role" }), options).reason).toBe("role");
  });

  it("rejeita tokens ainda não ativos e emitidos no futuro", () => {
    const options = { nowSeconds: NOW_SECONDS, clockToleranceSeconds: 0 };

    expect(inspectClientJwt(signToken({ nbf: NOW_SECONDS + 120 }), options).reason).toBe("not_active");
    expect(inspectServerJwt(signToken({ iat: NOW_SECONDS + 120 }), options).reason).toBe("issued_in_future");
  });

  it("rejeita JWT malformado e algoritmo none", () => {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({
      sub: USER_ID,
      aud: "authenticated",
      role: "authenticated",
      exp: NOW_SECONDS + 3600,
    })).toString("base64url");
    const noneToken = `${header}.${payload}.signature`;
    const options = { nowSeconds: NOW_SECONDS, clockToleranceSeconds: 0 };

    expect(inspectClientJwt("nao-e-jwt", options).reason).toBe("malformed");
    expect(inspectServerJwt(noneToken, options).reason).toBe("algorithm");
  });

  it("só persiste sessões JWT válidas e remove token inválido do storage", () => {
    const realNow = Math.floor(Date.now() / 1000);
    const validToken = jwt.sign({
      sub: USER_ID,
      aud: "authenticated",
      role: "authenticated",
      iat: realNow - 10,
      exp: realNow + 3600,
    }, TEST_SECRET, { algorithm: "HS256" });
    const storage = createStorage();

    storeAuthSession({ token: validToken, name: "Aura User", email: "user@example.com" }, storage);
    expect(storage.getItem("authToken")).toBe(validToken);
    expect(storage.getItem("authName")).toBe("Aura User");

    storage.setItem("authToken", "token-invalido");
    expect(getStoredAuthToken(storage)).toBe("");
    expect(storage.getItem("authToken")).toBeNull();
    expect(storage.getItem("authName")).toBeNull();
    expect(storage.getItem("authEmail")).toBe("user@example.com");
  });

  it("recusa tokens prestes a expirar quando há validade mínima exigida", () => {
    const token = signToken({ exp: NOW_SECONDS + 30 });
    const inspection = inspectClientJwt(token, {
      nowSeconds: NOW_SECONDS,
      clockToleranceSeconds: 0,
      minValiditySeconds: 60,
    });

    expect(inspection).toMatchObject({ valid: false, reason: "expiring" });
  });
});
