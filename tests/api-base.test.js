import { describe, expect, it } from "vitest";
import { normalizeApiBase } from "../src/lib/apiBase";

describe("origem da API", () => {
  it("usa a API relativa quando localhost foi configurado em uma página publicada", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "aura-finance.vercel.app" })).toBe("");
  });

  it("mantém localhost durante o desenvolvimento local", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "localhost" })).toBe("http://localhost:3001");
  });

  it("usa o backend local padrão quando VITE_API_URL não foi definido", () => {
    expect(normalizeApiBase("", { hostname: "localhost" })).toBe("http://localhost:3001");
    expect(normalizeApiBase("", { hostname: "127.0.0.1" })).toBe("http://localhost:3001");
  });

  it("remove barras e o sufixo /api de uma API remota", () => {
    expect(normalizeApiBase("https://api.aura.finance/api/", { hostname: "aura-finance.vercel.app" })).toBe("https://api.aura.finance");
  });
});
