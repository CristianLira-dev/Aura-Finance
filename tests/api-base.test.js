import { describe, expect, it } from "vitest";
import { normalizeApiBase, PRODUCTION_API_BASE } from "../src/lib/apiBase";

describe("origem da API", () => {
  it("usa o backend Render quando a página publicada não tem VITE_API_URL", () => {
    expect(normalizeApiBase("", { hostname: "aura-finance-system.vercel.app" })).toBe(PRODUCTION_API_BASE);
  });

  it("usa o backend Render por padrão durante o desenvolvimento local", () => {
    expect(normalizeApiBase("", { hostname: "localhost" })).toBe(PRODUCTION_API_BASE);
    expect(normalizeApiBase("", { hostname: "127.0.0.1" })).toBe(PRODUCTION_API_BASE);
  });

  it("substitui uma URL localhost configurada quando a página está publicada", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "aura-finance-system.vercel.app" })).toBe(PRODUCTION_API_BASE);
  });

  it("permite usar explicitamente o backend local durante o desenvolvimento", () => {
    expect(normalizeApiBase("http://localhost:3001", { hostname: "localhost" })).toBe("http://localhost:3001");
  });

  it("remove barras e o sufixo /api de uma API remota configurada", () => {
    expect(normalizeApiBase("https://aura-finance-3js8.onrender.com/api/", { hostname: "aura-finance-system.vercel.app" })).toBe("https://aura-finance-3js8.onrender.com");
  });
});
