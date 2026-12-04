import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function read(relativePath) {
  return fs.readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");
}

describe("fluxo rápido de login", () => {
  it("mantém o endpoint /api/login no caminho crítico apenas da autenticação", () => {
    const server = read("../backend/server.js");
    const start = server.indexOf('app.post("/api/login"');
    const end = server.indexOf('app.post("/api/auth/verify-email"', start);
    const route = server.slice(start, end);

    expect(route).toContain("signInWithPassword");
    expect(route).not.toContain("isEmailVerificationDue");
    expect(route).not.toContain("createEmailVerificationChallenge");
    expect(route).not.toContain("findUserByEmail");
    expect(route).not.toContain("findAuthUserByEmail");
  });

  it("não espera o processamento de agendamentos antes de sair da página de login", () => {
    const login = read("../src/pages/Login.jsx");

    expect(login).not.toContain("processScheduledTransactionsOnLogin");
    expect(login).toContain("storeAuthSession({");
    expect(login).toContain('navigate(location.state?.from?.pathname || "/aura", { replace: true });');
  });

  it("faz a verificação periódica e os agendamentos já dentro do /aura", () => {
    const aura = read("../src/pages/aura.jsx");

    expect(aura).toContain('authPendingVerificationToken');
    expect(aura).toContain("processScheduledTransactionsOnLogin({");
    expect(aura).toContain("checkEmailVerification()");
  });
});
